import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { DetallesVentaService } from './detalles-venta.service';
import { DetalleVenta } from './entities/detalle-venta.entity';
import { Venta } from '../ventas/entities/venta.entity';
import {
  createQueryBuilderMock,
  createRepositoryMock,
} from '../common/testing/mocks';

describe('DetallesVentaService', () => {
  let service: DetallesVentaService;
  let repoDetalles: ReturnType<typeof createRepositoryMock>;
  let repoVentas: ReturnType<typeof createRepositoryMock>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DetallesVentaService,
        {
          provide: getRepositoryToken(DetalleVenta),
          useValue: createRepositoryMock(),
        },
        {
          provide: getRepositoryToken(Venta),
          useValue: createRepositoryMock(),
        },
      ],
    }).compile();

    service = module.get<DetallesVentaService>(DetallesVentaService);
    repoDetalles = module.get(getRepositoryToken(DetalleVenta));
    repoVentas = module.get(getRepositoryToken(Venta));
  });

  describe('crear', () => {
    it('calcula el subtotal con cantidad por precio unitario', async () => {
      repoDetalles.save.mockImplementation(async (dato: any) => dato);

      const detalle = await service.crear({
        idVenta: 1,
        idPantalla: 2,
        cantidad: 2,
        precioUnitario: 15.25,
      } as any);

      expect(detalle.subtotal).toBe(30.5);
    });
  });

  describe('obtenerPorId', () => {
    it('lanza NotFoundException con el id en el mensaje', async () => {
      repoDetalles.findOne.mockResolvedValue(null);

      await expect(service.obtenerPorId(77)).rejects.toThrow(
        'El detalle de venta con ID 77 no existe',
      );
    });
  });

  describe('actualizar', () => {
    it('recalcula el subtotal y el total de la venta', async () => {
      const detalle: any = {
        id: 1,
        idVenta: 8,
        cantidad: 1,
        precioUnitario: 10,
        subtotal: 10,
      };
      repoDetalles.findOne.mockResolvedValue(detalle);
      repoDetalles.save.mockImplementation(async (dato: any) => dato);

      const qb = createQueryBuilderMock();
      qb.getRawOne.mockResolvedValue({ total: '40' });
      repoDetalles.createQueryBuilder.mockReturnValue(qb);

      const resultado = await service.actualizar(1, {
        cantidad: 4,
        precioUnitario: 10,
      } as any);

      expect(resultado.subtotal).toBe(40);
      expect(repoVentas.update).toHaveBeenCalledWith(8, { total: 40 });
    });
  });

  describe('eliminar', () => {
    it('hace soft delete del detalle', async () => {
      const detalle = { id: 1 };
      repoDetalles.findOne.mockResolvedValue(detalle);
      repoDetalles.softRemove.mockResolvedValue(detalle);

      await expect(service.eliminar(1)).resolves.toBe(detalle);
      expect(repoDetalles.softRemove).toHaveBeenCalledWith(detalle);
    });
  });
});
