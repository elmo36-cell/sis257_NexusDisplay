import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateVentaDto } from './dto/create-venta.dto';
import { UpdateVentaDto } from './dto/update-venta.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Venta } from './entities/venta.entity';
import { DataSource, FindOptionsRelations, In, Repository } from 'typeorm';
import { Pantalla } from '../pantallas/entities/pantalla.entity';
import { InventarioAlmacen } from '../inventario-almacen/entities/inventario-almacen.entity';
import { DetalleVenta } from '../detalles-venta/entities/detalle-venta.entity';
import { Almacen } from '../almacenes/entities/almacen.entity';
import { TipoPago } from './enums/tipo-pago.enum';
import { Cliente } from '../clientes/entities/cliente.entity';

const RELACIONES_VENTA: FindOptionsRelations<Venta> = {
  usuario: true,
  almacen: true,
  cliente: true,
  detalles: {
    pantalla: {
      modelo: { marca: true },
      calidad: true,
    },
  },
};

interface UsuarioAutenticado {
  id?: number;
  rol?: string;
  idAlmacen?: number | null;
}

@Injectable()
export class VentasService {
  constructor(
    @InjectRepository(Venta)
    private readonly repositorioVentas: Repository<Venta>,

    @InjectRepository(Cliente)
    private readonly repositorioClientes: Repository<Cliente>,

    private readonly fuenteDatos: DataSource,
  ) {}

  // Consulta interna: no aplica restricciones de rol.
  private async obtenerVentaInterna(id: number): Promise<Venta> {
    const venta = await this.repositorioVentas.findOne({
      where: { id },
      relations: RELACIONES_VENTA,
    });

    if (!venta) {
      throw new NotFoundException(`La venta con ID ${id} no existe`);
    }

    return venta;
  }

  // Registrar una venta y descontar el inventario.
  async crear(
    datosVenta: CreateVentaDto,
    usuario?: UsuarioAutenticado,
  ): Promise<Venta> {
    if (!datosVenta.detalles || datosVenta.detalles.length === 0) {
      throw new BadRequestException(
        'La venta debe contener al menos una pantalla en el detalle',
      );
    }

    if (!datosVenta.idUsuario) {
      throw new BadRequestException(
        'No se pudo identificar al usuario que registra la venta',
      );
    }

    const ejecutor = this.fuenteDatos.createQueryRunner();
    await ejecutor.connect();
    await ejecutor.startTransaction();

    try {
      // 1. Verificar almacén.
      const almacen = await ejecutor.manager.findOne(Almacen, {
        where: { id: datosVenta.idAlmacen },
      });

      if (!almacen) {
        throw new NotFoundException(
          `El almacén con ID ${datosVenta.idAlmacen} no existe`,
        );
      }

      // 2. Resolver el cliente. Un CLIENTE nunca elige la ficha: la venta se
      // vincula siempre a la suya, aunque mande otro idCliente en el body.
      let idCliente = datosVenta.idCliente ?? null;

      if (usuario?.rol === 'CLIENTE') {
        if (!usuario.id) {
          throw new BadRequestException(
            'No se pudo identificar al cliente que registra la venta',
          );
        }

        const clientePropio = await ejecutor.manager.findOne(Cliente, {
          where: { usuario: { id: Number(usuario.id) } },
        });

        if (!clientePropio) {
          throw new NotFoundException('Esta cuenta no tiene un cliente vinculado');
        }

        idCliente = clientePropio.id;
      }

      let cliente: Cliente | null = null;

      if (idCliente != null) {
        cliente = await ejecutor.manager.findOne(Cliente, {
          where: { id: idCliente },
        });

        if (!cliente) {
          throw new NotFoundException(`El cliente con ID ${idCliente} no existe`);
        }
      }

      // 3. Crear cabecera.
      const venta = new Venta();
      venta.idCliente = cliente?.id ?? null;
      venta.cliente = cliente;
      venta.idUsuario = datosVenta.idUsuario;
      venta.idAlmacen = datosVenta.idAlmacen;
      venta.tipoPago = datosVenta.tipoPago ?? TipoPago.EFECTIVO;
      venta.total = 0;

      const ventaGuardada = await ejecutor.manager.save(Venta, venta);

      let totalAcumulado = 0;

      // 4. Obtener pantallas e inventarios.
      const idsPantallas = datosVenta.detalles.map((item) => item.idPantalla);

      const pantallasPorId = new Map(
        (
          await ejecutor.manager.find(Pantalla, {
            where: { id: In(idsPantallas) },
          })
        ).map((pantalla): [number, Pantalla] => [pantalla.id, pantalla]),
      );

      const inventariosPorPantalla = new Map(
        (
          await ejecutor.manager.find(InventarioAlmacen, {
            where: {
              idPantalla: In(idsPantallas),
              idAlmacen: datosVenta.idAlmacen,
            },
          })
        ).map((inventario): [number, InventarioAlmacen] => [
          inventario.idPantalla,
          inventario,
        ]),
      );

      // 5. Procesar detalles y descontar stock.
      for (const item of datosVenta.detalles) {
        const pantalla = pantallasPorId.get(item.idPantalla);

        if (!pantalla) {
          throw new NotFoundException(
            `La pantalla con ID ${item.idPantalla} no existe`,
          );
        }

        const inventario = inventariosPorPantalla.get(item.idPantalla);

        if (!inventario || inventario.cantidad < item.cantidad) {
          const disponible = inventario ? inventario.cantidad : 0;

          throw new BadRequestException(
            `Stock insuficiente para "${pantalla.nombre}" en el almacén "${almacen.nombre}". Disponible: ${disponible}, Solicitado: ${item.cantidad}`,
          );
        }

        inventario.cantidad -= Number(item.cantidad);

        await ejecutor.manager.save(InventarioAlmacen, inventario);

        const precioAplicado =
          item.precioUnitario !== undefined && item.precioUnitario !== null
            ? Number(item.precioUnitario)
            : Number(pantalla.precioVenta);

        const subtotal = Number(
          (Number(item.cantidad) * precioAplicado).toFixed(2),
        );

        totalAcumulado += subtotal;

        const detalle = new DetalleVenta();
        detalle.idVenta = ventaGuardada.id;
        detalle.idPantalla = item.idPantalla;
        detalle.cantidad = Number(item.cantidad);
        detalle.precioUnitario = precioAplicado;
        detalle.subtotal = subtotal;

        await ejecutor.manager.save(DetalleVenta, detalle);
      }

      // 6. Actualizar total.
      ventaGuardada.total = Number(totalAcumulado.toFixed(2));

      await ejecutor.manager.save(Venta, ventaGuardada);

      await ejecutor.commitTransaction();

      return this.obtenerVentaInterna(ventaGuardada.id);
    } catch (error) {
      await ejecutor.rollbackTransaction();
      throw error;
    } finally {
      await ejecutor.release();
    }
  }

  // Listar ventas según el rol.
  async listar(usuario?: UsuarioAutenticado): Promise<Venta[]> {
    const esVendedor = usuario?.rol === 'VENDEDOR';
    const esCliente = usuario?.rol === 'CLIENTE';

    if (esVendedor && !usuario?.idAlmacen) {
      return [];
    }

    if (esCliente && !usuario?.id) {
      return [];
    }

    const where = esVendedor
      ? { idAlmacen: Number(usuario.idAlmacen) }
      : esCliente
        ? {
            cliente: {
              usuario: {
                id: Number(usuario.id),
              },
            },
          }
        : {};

    return this.repositorioVentas.find({
      where,
      relations: RELACIONES_VENTA,
      order: { id: 'DESC' },
    });
  }

  // Consultar una venta según el usuario autenticado.
  async obtenerPorId(id: number, usuario?: UsuarioAutenticado): Promise<Venta> {
    const venta = await this.obtenerVentaInterna(id);

    if (usuario?.rol === 'ADMIN') {
      return venta;
    }

    if (usuario?.rol === 'VENDEDOR') {
      if (!usuario.idAlmacen || venta.idAlmacen !== Number(usuario.idAlmacen)) {
        throw new NotFoundException('La venta no existe');
      }

      return venta;
    }

    if (usuario?.rol === 'CLIENTE') {
      if (
        !usuario.id ||
        !venta.cliente ||
        venta.cliente.idUsuario !== Number(usuario.id)
      ) {
        throw new NotFoundException('La venta no existe');
      }

      return venta;
    }

    throw new NotFoundException('La venta no existe');
  }

  // Actualizar cliente de una venta.
  async actualizar(
    id: number,
    datosVenta: UpdateVentaDto,
    usuario?: UsuarioAutenticado,
  ): Promise<Venta> {
    const venta = await this.obtenerVentaInterna(id);

    if (usuario?.rol === 'VENDEDOR') {
      if (!usuario.idAlmacen || venta.idAlmacen !== Number(usuario.idAlmacen)) {
        throw new NotFoundException('La venta no existe');
      }
    } else if (usuario?.rol !== 'ADMIN') {
      throw new NotFoundException('La venta no existe');
    }

    if (datosVenta.idCliente !== undefined) {
      if (datosVenta.idCliente === null) {
        venta.idCliente = null;
        venta.cliente = null;
      } else {
        const cliente = await this.repositorioClientes.findOneBy({
          id: datosVenta.idCliente,
        });

        if (!cliente) {
          throw new NotFoundException(
            `El cliente con ID ${datosVenta.idCliente} no existe`,
          );
        }

        venta.idCliente = cliente.id;
        venta.cliente = cliente;
      }
    }

    await this.repositorioVentas.save(venta);

    return this.obtenerVentaInterna(id);
  }

  // Anular venta y devolver las unidades al inventario.
  async eliminar(id: number, usuario?: UsuarioAutenticado): Promise<Venta> {
    if (usuario?.rol !== 'ADMIN') {
      throw new NotFoundException('La venta no existe');
    }

    const venta = await this.obtenerVentaInterna(id);

    const ejecutor = this.fuenteDatos.createQueryRunner();
    await ejecutor.connect();
    await ejecutor.startTransaction();

    try {
      if (venta.detalles && venta.detalles.length > 0) {
        for (const detalle of venta.detalles) {
          let inventario = await ejecutor.manager.findOne(InventarioAlmacen, {
            where: {
              idPantalla: detalle.idPantalla,
              idAlmacen: venta.idAlmacen,
            },
          });

          if (inventario) {
            inventario.cantidad += Number(detalle.cantidad);

            await ejecutor.manager.save(InventarioAlmacen, inventario);
          } else {
            inventario = new InventarioAlmacen();
            inventario.idPantalla = detalle.idPantalla;
            inventario.idAlmacen = venta.idAlmacen;
            inventario.cantidad = Number(detalle.cantidad);

            await ejecutor.manager.save(InventarioAlmacen, inventario);
          }

          await ejecutor.manager.softRemove(DetalleVenta, detalle);
        }
      }

      const ventaEliminada = await ejecutor.manager.softRemove(Venta, venta);

      await ejecutor.commitTransaction();

      return ventaEliminada;
    } catch (error) {
      await ejecutor.rollbackTransaction();
      throw error;
    } finally {
      await ejecutor.release();
    }
  }
}
