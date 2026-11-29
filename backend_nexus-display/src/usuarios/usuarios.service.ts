import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { RegistroClienteDto } from './dto/registro-cliente.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { Usuario } from './entities/usuario.entity';
import { Cliente } from '../clientes/entities/cliente.entity';

import { RolNombre } from './enums/rol-nombre.enum';
import { ID_ROL_POR_NOMBRE } from './enums/rol-id.enum';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';

@Injectable()
export class UsuariosService implements OnModuleInit {
  constructor(
    @InjectRepository(Usuario)
    private repositorioUsuarios: Repository<Usuario>,

    @InjectRepository(Cliente)
    private repositorioClientes: Repository<Cliente>,

    private dataSource: DataSource,
  ) {}

  /**
   * Al arrancar la API me aseguro de que existan los usuarios de prueba
   * (admin, vendedor y cliente). Si ya existen no los piso: solo les completo
   * los datos que estén vacíos, así no se pierden las claves ya cambiadas.
   */
async onModuleInit() {
  const usuariosBase = [
    {
      nombreUsuario: 'admin',
      nombre: 'Carlos',
      primerApellido: 'Mendoza',
      segundoApellido: 'Rojas',
      correo: 'admin@nexusdisplay.com',
      telefono: '70011122',
      clave: process.env.DEFAULT_PASSWORD || '123456',
      rol: RolNombre.ADMIN,
      activo: true,
    },
    {
      nombreUsuario: 'vendedor',
      nombre: 'Lucía',
      primerApellido: 'Fernández',
      segundoApellido: 'Vargas',
      correo: 'vendedor@nexusdisplay.com',
      telefono: '70033344',
      clave: process.env.DEFAULT_PASSWORD || '123456',
      rol: RolNombre.VENDEDOR,
      activo: true,
    },
    {
      nombreUsuario: 'cliente',
      nombre: 'Diego',
      primerApellido: 'Ramírez',
      segundoApellido: 'Soto',
      correo: 'cliente@nexusdisplay.com',
      telefono: '70055566',
      documento: 'CLIENTE-01',
      clave: process.env.DEFAULT_PASSWORD || '123456',
      rol: RolNombre.CLIENTE,
      activo: true,
    },
  ];

  for (const item of usuariosBase) {
    let existente = await this.repositorioUsuarios.findOneBy({
      nombreUsuario: item.nombreUsuario,
    });

    if (!existente) {
      const nuevo = new Usuario();
      Object.assign(nuevo, item);

      nuevo.idRol = ID_ROL_POR_NOMBRE[item.rol];

      existente = await this.repositorioUsuarios.save(nuevo);
    } else {
      let modificado = false;

      if (existente.rol !== item.rol) {
        existente.rol = item.rol;
        modificado = true;
      }

      if (!existente.idRol) {
        existente.idRol = ID_ROL_POR_NOMBRE[item.rol];
        modificado = true;
      }

      if (!existente.telefono) {
        existente.telefono = item.telefono;
        modificado = true;
      }

      if (!existente.nombre) {
        existente.nombre = item.nombre;
        modificado = true;
      }

      if (!existente.primerApellido) {
        existente.primerApellido = item.primerApellido;
        modificado = true;
      }

      if (!existente.segundoApellido) {
        existente.segundoApellido = item.segundoApellido;
        modificado = true;
      }

      if (modificado) {
        existente = await this.repositorioUsuarios.save(existente);
      }
    }

    // Sincronizar el usuario de prueba CLIENTE
    if (item.rol === RolNombre.CLIENTE) {
      const clienteVinculado = await this.repositorioClientes.findOne({
        where: {
          usuario: { id: existente.id },
        },
        withDeleted: true,
      });

      if (!clienteVinculado) {
        const clientePorCi = await this.repositorioClientes.findOne({
          where: { ci: item.documento },
          withDeleted: true,
        });

        if (!clientePorCi) {
          const nombreCompleto = [
            item.nombre,
            item.primerApellido,
            item.segundoApellido,
          ]
            .filter((nombre) => nombre.trim() !== '')
            .join(' ');

          const nuevoCliente = this.repositorioClientes.create({
            nombre: nombreCompleto,
            ci: item.documento,
            telefono: item.telefono,
            direccion: null,
            usuario: existente,
          });

          await this.repositorioClientes.save(nuevoCliente);
        }
      }
    }
  }
}

  /**
   * Crear usuario desde el panel.
   * - Un cliente no puede crear usuarios.
   * - Un vendedor solo puede dar de alta clientes.
   * - El admin puede crear cualquier rol.
   * El rol final lo decido acá en el backend, no uso el que venga del
   * formulario, y también reviso que no se repita el usuario ni el correo.
   */
  async crear(
    datosUsuario: CreateUsuarioDto,
    rolCreador?: RolNombre,
    idAlmacenCreador?: number | null,
  ): Promise<Usuario> {
    if (rolCreador === RolNombre.CLIENTE) {
      throw new ForbiddenException(
        'Los clientes no tienen permiso para registrar usuarios.',
      );
    }

    const rolSolicitado = datosUsuario.rol || RolNombre.CLIENTE;

    // El vendedor solamente puede registrar clientes
    if (
      rolCreador === RolNombre.VENDEDOR &&
      rolSolicitado !== RolNombre.CLIENTE
    ) {
      throw new ForbiddenException(
        'Como VENDEDOR solo tienes permiso para añadir nuevos clientes.',
      );
    }

    const existe = await this.repositorioUsuarios.findOne({
      where: [
        { nombreUsuario: datosUsuario.nombreUsuario },
        { correo: datosUsuario.correo },
      ],
    });

    if (existe) {
      throw new ConflictException('El usuario o correo ya existe');
    }

    const usuario = new Usuario();
    Object.assign(usuario, datosUsuario);

    usuario.rol =
      rolCreador === RolNombre.ADMIN ? rolSolicitado : RolNombre.CLIENTE;

    usuario.idRol = ID_ROL_POR_NOMBRE[usuario.rol];

    // Si lo registra un vendedor, asignamos su almacén
    if (rolCreador === RolNombre.VENDEDOR) {
      usuario.idAlmacen = idAlmacenCreador ?? null;
    }

    return this.dataSource.transaction(async (manager) => {
      const repositorioUsuarios = manager.getRepository(Usuario);
      const repositorioClientes = manager.getRepository(Cliente);

      const guardado = await repositorioUsuarios.save(usuario);

      // Solo generamos un registro en clientes si el rol es CLIENTE
      if (guardado.rol === RolNombre.CLIENTE) {
        if (!guardado.documento) {
          throw new ConflictException(
            'El documento es obligatorio para registrar un cliente.',
          );
        }

        const clienteExistente = await repositorioClientes.findOne({
          where: { ci: guardado.documento },
        });

        if (clienteExistente) {
          throw new ConflictException(
            'Ya existe un cliente registrado con ese documento.',
          );
        }

        const nombreCompleto = [
          guardado.nombre,
          guardado.primerApellido,
          guardado.segundoApellido,
        ]
          .filter(
            (nombre) => typeof nombre === 'string' && nombre.trim() !== '',
          )
          .join(' ');

        const cliente = repositorioClientes.create({
          nombre: nombreCompleto,
          ci: guardado.documento,
          telefono: guardado.telefono ?? null,
          direccion: null,
          usuario: guardado,
        });

        await repositorioClientes.save(cliente);
      }

      const respuesta: Partial<Usuario> = { ...guardado };
      delete respuesta.clave;

      return respuesta as Usuario;
    });
  }

  /**
   * Registro de un cliente nuevo desde la web (sin sesión).
   * Primero reviso si ya existe el usuario o el correo y devuelvo un 409.
   * El rol siempre es CLIENTE y el id_rol lo saco del enum; la clave la
   * encripta sola la entidad antes de guardar.
   * El catch del código 23505 es por si dos personas se registran al mismo
   * tiempo con el mismo usuario: ahí responde la restricción UNIQUE de Postgres.
   */

  async registrarCliente(dto: RegistroClienteDto) {
    const usuarioExistente = await this.repositorioUsuarios.findOne({
      where: [{ nombreUsuario: dto.nombreUsuario }, { correo: dto.correo }],
      withDeleted: true,
    });

    if (usuarioExistente) {
      throw new ConflictException(
        'El nombre de usuario o correo ya está registrado',
      );
    }

    const idRol = ID_ROL_POR_NOMBRE[RolNombre.CLIENTE];

    return this.dataSource.transaction(async (manager) => {
      const repositorioUsuarios = manager.getRepository(Usuario);
      const repositorioClientes = manager.getRepository(Cliente);

      const clienteExistente = await repositorioClientes.findOne({
        where: { ci: dto.documento },
        withDeleted: true,
      });

      if (clienteExistente) {
        throw new ConflictException(
          'El documento ya está registrado como cliente',
        );
      }

      const usuario = repositorioUsuarios.create({
        nombre: dto.nombre,
        primerApellido: dto.primerApellido,
        segundoApellido: dto.segundoApellido,
        nombreUsuario: dto.nombreUsuario,
        correo: dto.correo,
        telefono: dto.telefono,
        documento: dto.documento,
        clave: dto.clave,
        rol: RolNombre.CLIENTE,
        idRol,
        activo: true,
      });

      const usuarioGuardado = await repositorioUsuarios.save(usuario);

      const nombreCompleto = [
        dto.nombre,
        dto.primerApellido,
        dto.segundoApellido,
      ]
        .filter((nombre) => typeof nombre === 'string' && nombre.trim() !== '')
        .join(' ');

      const cliente = repositorioClientes.create({
        nombre: nombreCompleto,
        ci: dto.documento,
        telefono: dto.telefono ?? null,
        direccion: null,
        usuario: usuarioGuardado,
      });

      await repositorioClientes.save(cliente);

      return usuarioGuardado;
    });
  }
  async listar(rolSolicitante?: RolNombre): Promise<Usuario[]> {
    // El VENDEDOR solo ve la lista de CLIENTES; el ADMIN ve todos
    if (rolSolicitante === RolNombre.VENDEDOR) {
      return this.repositorioUsuarios.find({
        where: { rol: RolNombre.CLIENTE },
        order: { id: 'ASC' },
      });
    }
    return this.repositorioUsuarios.find({ order: { id: 'ASC' } });
  }

  /**
   * Devuelvo solo los vendedores y admins activos con su contacto, para
   * mostrarlos en el catálogo. No mando la clave ni datos de más.
   */
  async obtenerContactosVendedores() {
    const usuarios = await this.repositorioUsuarios.find({
      where: { activo: true },
      order: { id: 'ASC' },
    });
    return usuarios
      .filter((u) => u.rol === RolNombre.VENDEDOR || u.rol === RolNombre.ADMIN)
      .map((u) => ({
        id: u.id,
        nombreUsuario: u.nombreUsuario,
        nombreCompleto: [u.nombre, u.primerApellido, u.segundoApellido]
          .filter(Boolean)
          .join(' '),
        correo: u.correo,
        telefono: u.telefono || 'Sin número registrado',
        rol: u.rol,
      }));
  }

  async obtenerPorId(id: number): Promise<Usuario> {
    const usuario = await this.repositorioUsuarios.findOneBy({ id });
    if (!usuario) throw new NotFoundException('El usuario no existe');
    return usuario;
  }

  /**
   * Traigo el usuario para el login. Pido la clave a mano porque en la entidad
   * está con select:false, o sea que no viene en las consultas normales.
   */
  async validarUsuario(nombreUsuario: string): Promise<Usuario | null> {
    return this.repositorioUsuarios
      .createQueryBuilder('usuario')
      .select([
        'usuario.id',
        'usuario.nombreUsuario',
        'usuario.nombre',
        'usuario.primerApellido',
        'usuario.segundoApellido',
        'usuario.correo',
        'usuario.telefono',
        'usuario.rol',
        'usuario.activo',
        'usuario.idAlmacen',
      ])
      .addSelect('usuario.clave')
      .where('usuario.nombreUsuario = :nombreUsuario', {
        nombreUsuario: nombreUsuario.trim(),
      })
      .getOne();
  }

  async actualizar(
    id: number,
    datosUsuario: UpdateUsuarioDto,
  ): Promise<Usuario> {
    const usuario = await this.obtenerPorId(id);
    Object.assign(usuario, datosUsuario);
    const actualizado = await this.repositorioUsuarios.save(usuario);
    delete (actualizado as any).clave;
    return actualizado;
  }

  async eliminar(id: number): Promise<Usuario> {
    const usuario = await this.obtenerPorId(id);
    return this.repositorioUsuarios.softRemove(usuario);
  }
}
