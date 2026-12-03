import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { InventarioAlmacenService } from './inventario-almacen.service';
import { InventarioAlmacen } from './entities/inventario-almacen.entity';
import { createRepositoryMock } from '../common/testing/mocks';

describe('InventarioAlmacenService', () => {
  let service: InventarioAlmacenService;
  let repositorio: ReturnType<typeof createRepositoryMock>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InventarioAlmacenService,
        {
          provide: getRepositoryToken(InventarioAlmacen),
          useValue: createRepositoryMock(),
        },
      ],
    }).compile();

    service = module.get<InventarioAlmacenService>(InventarioAlmacenService);
    repositorio = module.get(getRepositoryToken(InventarioAlmacen));
  });

  describe('crear', () => {
    it('guarda cuando la pantalla no existe todavía en ese almacén', async () => {
      repositorio.findOneBy.mockResolvedValue(null);
      repositorio.save.mockImplementation(async (dato: any) => dato);

      const resultado = await service.crear({
        idPantalla: 1,
        idAlmacen: 2,
        cantidad: 5,
      } as any);

      expect(repositorio.findOneBy).toHaveBeenCalledWith({
        idPantalla: 1,
        idAlmacen: 2,
      });
      expect(resultado.cantidad).toBe(5);
    });

    it('lanza ConflictException si ya hay inventario de esa pantalla en el almacén', async () => {
      repositorio.findOneBy.mockResolvedValue({ id: 1 });

      await expect(
        service.crear({ idPantalla: 1, idAlmacen: 2 } as any),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(repositorio.save).not.toHaveBeenCalled();
    });
  });

  describe('listar', () => {
    it('devuelve vacío al vendedor sin sucursal asignada', async () => {
      await expect(
        service.listar({ rol: 'VENDEDOR', idAlmacen: null }),
      ).resolves.toEqual([]);
      expect(repositorio.find).not.toHaveBeenCalled();
    });

    it('filtra por la sucursal del vendedor', async () => {
      repositorio.find.mockResolvedValue([{ id: 1 }]);

      await service.listar({ rol: 'VENDEDOR', idAlmacen: 2 });

      expect(repositorio.find).toHaveBeenCalledWith(
        expect.objectContaining({ where: { idAlmacen: 2 } }),
      );
    });

    it('el admin ve todas las sucursales', async () => {
      repositorio.find.mockResolvedValue([]);

      await service.listar({ rol: 'ADMIN', idAlmacen: null });

      expect(repositorio.find).toHaveBeenCalledWith(
        expect.objectContaining({ where: {} }),
      );
    });
  });

  describe('obtenerPorId', () => {
    it('lanza NotFoundException cuando no existe', async () => {
      repositorio.findOne.mockResolvedValue(null);

      await expect(service.obtenerPorId(99)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('eliminar', () => {
    it('hace soft delete del registro', async () => {
      const fila = { id: 4 };
      repositorio.findOne.mockResolvedValue(fila);
      repositorio.softRemove.mockResolvedValue(fila);

      await expect(service.eliminar(4)).resolves.toBe(fila);
      expect(repositorio.softRemove).toHaveBeenCalledWith(fila);
    });
  });
});
