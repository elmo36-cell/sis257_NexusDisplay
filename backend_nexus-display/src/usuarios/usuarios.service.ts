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

  /*Al arrancar la API me aseguro de que existan los usuarios de prueba
   (admin y vendedor). Si ya existen no los piso: solo les completo
   los datos que estén vacíos, así no se pierden las claves ya cambiadas*/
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
      idAlmacen: null as number | null,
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
      // Sucursal de demostración: sin almacén el vendedor no puede vender ni
      // consultar inventario, porque las rutas se acotan a su sucursal.
      idAlmacen: 1,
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

      /*Completo la sucursal del vendedor de prueba si quedó sin asignar; si ya
       tiene una, la respeto*/
      if (!existente.idAlmacen && item.idAlmacen) {
        existente.idAlmacen = item.idAlmacen;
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
  }
}

  /*Crear usuario interno desde el panel del administrador.
   Los clientes se gestionan en /clientes, así que acá solo se aceptan
   ADMIN y VENDEDOR. También reviso que no se repita el usuario ni el correo*/
  async crear(
    datosUsuario: CreateUsuarioDto,
    rolCreador?: RolNombre,
  ): Promise<Usuario> {
    /*Solo el admin gestiona cuentas internas; los clientes se dan de alta en
    su propio módulo (/clientes), no como usuarios*/
    if (rolCreador !== RolNombre.ADMIN) {
      throw new ForbiddenException(
        'Solo el administrador puede crear cuentas de usuario. Los clientes se registran desde el módulo Clientes.',
      );
    }

    const rolSolicitado = datosUsuario.rol || RolNombre.VENDEDOR;

    if (rolSolicitado === RolNombre.CLIENTE) {
      throw new ForbiddenException(
        'Los clientes se registran desde el módulo Clientes, no como usuarios.',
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

    usuario.rol = rolSolicitado;
    usuario.idRol = ID_ROL_POR_NOMBRE[usuario.rol];

    const guardado = await this.repositorioUsuarios.save(usuario);
    const respuesta: Partial<Usuario> = { ...guardado };
    delete respuesta.clave;

    return respuesta as Usuario;
  }

  /*Registro de un cliente nuevo desde la web (sin sesión).
   Primero reviso si ya existe el usuario o el correo y devuelvo un 409.
   El rol siempre es CLIENTE y el id_rol lo saco del enum; la clave la
   encripta sola la entidad antes de guardar.
   El catch del código 23505 es por si dos personas se registran al mismo
   tiempo con el mismo usuario: ahí responde la restricción UNIQUE de Postgres*/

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
  async listar(): Promise<Usuario[]> {
    /*La lista de cuentas es solo para el panel del administrador; los clientes
    se consultan desde /clientes*/
    return this.repositorioUsuarios.find({ order: { id: 'ASC' } });
  }

  /*Devuelvo solo los vendedores y admins activos con su contacto, para
   mostrarlos en el catálogo. No mando la clave ni datos de más*/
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

  /*Traigo el usuario para el login. Pido la clave a mano porque en la entidad
   está con select:false, o sea que no viene en las consultas normales*/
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
