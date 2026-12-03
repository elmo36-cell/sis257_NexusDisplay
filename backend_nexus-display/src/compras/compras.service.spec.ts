import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import {
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { ComprasService } from './compras.service';
import { Compra } from './entities/compra.entity';
import {
  createDataSourceMock,
  createQueryBuilderMock,
  createQueryRunnerMock,
  createRepositoryMock,
} from '../common/testing/mocks';

describe('ComprasService', () => {
  let service: ComprasService;
  let repositorio: ReturnType<typeof createRepositoryMock>;
  let fuenteDatos: ReturnType<typeof createDataSourceMock>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ComprasService,
        {
          provide: getRepositoryToken(Compra),
          useValue: createRepositoryMock(),
        },
        { provide: DataSource, useValue: createDataSourceMock() },
      ],
    }).compile();

    service = module.get<ComprasService>(ComprasService);
    repositorio = module.get(getRepositoryToken(Compra));
    fuenteDatos = module.get(DataSource);
  });

  describe('crear', () => {
    it('exige al menos una pantalla en el detalle', async () => {
      await expect(
        service.crear({ detalles: [] } as any),
      ).rejects.toBeInstanceOf(BadRequestException);
      await expect(service.crear({} as any)).rejects.toThrow(
        'La compra debe incluir al menos una pantalla en el detalle',
      );
    });
  });

  describe('obtenerPorId', () => {
    it('lanza NotFoundException cuando la compra no existe', async () => {
      repositorio.findOne.mockResolvedValue(null);

      await expect(service.obtenerPorId(99)).rejects.toBeInstanceOf(
        NotFoundException,
      );
      await expect(service.obtenerPorId(99)).rejects.toThrow(
        'La compra con ID 99 no existe',
      );
    });
  });

  describe('eliminar', () => {
    it('rechaza anular una compra con unidades ya vendidas y revierte la transacción', async () => {
      repositorio.findOne.mockResolvedValue({
        id: 1,
        idAlmacen: 2,
        fecha: new Date('2026-01-01'),
        detalles: [
          {
            idPantalla: 3,
            cantidad: 2,
            pantalla: { nombre: 'Pantalla X' },
          },
        ],
      });

      const consulta = createQueryBuilderMock();
      consulta.getRawOne.mockResolvedValue({ total: '2' });

      const ejecutor = createQueryRunnerMock();
      ejecutor.manager.createQueryBuilder.mockReturnValue(consulta);
      fuenteDatos.createQueryRunner.mockReturnValue(ejecutor);

      await expect(service.eliminar(1)).rejects.toThrow(
        'No se puede anular la compra: ya se vendieron unidades de Pantalla X (2 uds. vendidas)',
      );

      expect(ejecutor.rollbackTransaction).toHaveBeenCalled();
      expect(ejecutor.commitTransaction).not.toHaveBeenCalled();
      expect(ejecutor.release).toHaveBeenCalled();
      expect(ejecutor.manager.softRemove).not.toHaveBeenCalled();
    });

    it('anula la compra y devuelve el stock cuando no hay unidades vendidas', async () => {
      const compra: any = {
        id: 1,
        idAlmacen: 2,
        fecha: new Date('2026-01-01'),
        detalles: [{ idPantalla: 3, cantidad: 2 }],
      };
      repositorio.findOne.mockResolvedValue(compra);

      const consulta = createQueryBuilderMock();
      consulta.getRawOne.mockResolvedValue({ total: '0' });

      const ejecutor = createQueryRunnerMock();
      ejecutor.manager.createQueryBuilder.mockReturnValue(consulta);
      ejecutor.manager.createQueryBuilder.mockReturnValue(consulta);
      ejecutor.manager.softRemove.mockResolvedValue(compra);
      fuenteDatos.createQueryRunner.mockReturnValue(ejecutor);

      await service.eliminar(1);

      expect(ejecutor.commitTransaction).toHaveBeenCalled();
      expect(ejecutor.manager.softRemove).toHaveBeenCalled();
    });
  });
});
