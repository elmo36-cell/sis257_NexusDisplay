import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { DetallesCompraService } from './detalles-compra.service';
import { DetalleCompra } from './entities/detalle-compra.entity';
import { Compra } from '../compras/entities/compra.entity';
import {
  createQueryBuilderMock,
  createRepositoryMock,
} from '../common/testing/mocks';

describe('DetallesCompraService', () => {
  let service: DetallesCompraService;
  let repoDetalles: ReturnType<typeof createRepositoryMock>;
  let repoCompras: ReturnType<typeof createRepositoryMock>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DetallesCompraService,
        {
          provide: getRepositoryToken(DetalleCompra),
          useValue: createRepositoryMock(),
        },
        {
          provide: getRepositoryToken(Compra),
          useValue: createRepositoryMock(),
        },
      ],
    }).compile();

    service = module.get<DetallesCompraService>(DetallesCompraService);
    repoDetalles = module.get(getRepositoryToken(DetalleCompra));
    repoCompras = module.get(getRepositoryToken(Compra));
  });

  describe('crear', () => {
    it('calcula el subtotal con cantidad por costo unitario', async () => {
      repoDetalles.save.mockImplementation(async (dato: any) => dato);

      const detalle = await service.crear({
        idCompra: 1,
        idPantalla: 2,
        cantidad: 3,
        costoUnitario: 10.5,
      } as any);

      expect(detalle.subtotal).toBe(31.5);
    });
  });

  describe('obtenerPorId', () => {
    it('lanza NotFoundException cuando no existe', async () => {
      repoDetalles.findOne.mockResolvedValue(null);

      await expect(service.obtenerPorId(99)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('actualizar', () => {
    it('recalcula el subtotal y el total de la compra', async () => {
      const detalle: any = {
        id: 1,
        idCompra: 5,
        cantidad: 1,
        costoUnitario: 10,
        subtotal: 10,
      };
      repoDetalles.findOne.mockResolvedValue(detalle);
      repoDetalles.save.mockImplementation(async (dato: any) => dato);

      const qb = createQueryBuilderMock();
      qb.getRawOne.mockResolvedValue({ total: '15' });
      repoDetalles.createQueryBuilder.mockReturnValue(qb);

      const resultado = await service.actualizar(1, {
        cantidad: 3,
        costoUnitario: 5,
      } as any);

      expect(resultado.subtotal).toBe(15);
      expect(repoCompras.update).toHaveBeenCalledWith(5, { total: 15 });
    });
  });

  describe('eliminar', () => {
    it('hace soft delete del detalle', async () => {
      const detalle = { id: 1 };
      repoDetalles.findOne.mockResolvedValue(detalle);
      repoDetalles.softRemove.mockResolvedValue(detalle);

      await expect(service.eliminar(1)).resolves.toBe(detalle);
    });
  });
});
