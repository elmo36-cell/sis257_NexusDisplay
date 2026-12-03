import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import {
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { VentasService } from './ventas.service';
import { Venta } from './entities/venta.entity';
import { Cliente } from '../clientes/entities/cliente.entity';
import {
  createDataSourceMock,
  createRepositoryMock,
} from '../common/testing/mocks';

describe('VentasService', () => {
  let service: VentasService;
  let repositorio: ReturnType<typeof createRepositoryMock>;
  let fuenteDatos: ReturnType<typeof createDataSourceMock>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VentasService,
        {
          provide: getRepositoryToken(Venta),
          useValue: createRepositoryMock(),
        },
        {
          provide: getRepositoryToken(Cliente),
          useValue: createRepositoryMock(),
        },
        { provide: DataSource, useValue: createDataSourceMock() },
      ],
    }).compile();

    service = module.get<VentasService>(VentasService);
    repositorio = module.get(getRepositoryToken(Venta));
    fuenteDatos = module.get(DataSource);
  });

  describe('crear', () => {
    it('exige al menos una pantalla en el detalle', async () => {
      await expect(
        service.crear({ detalles: [] } as any),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('exige el usuario que registra la venta', async () => {
      await expect(
        service.crear({
          detalles: [{ idPantalla: 1, cantidad: 1 }],
        } as any),
      ).rejects.toThrow(
        'No se pudo identificar al usuario que registra la venta',
      );
      expect(fuenteDatos.createQueryRunner).not.toHaveBeenCalled();
    });
  });

  describe('obtenerPorId', () => {
    it('lanza NotFoundException cuando la venta no existe', async () => {
      repositorio.findOne.mockResolvedValue(null);

      await expect(service.obtenerPorId(99)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });
});
