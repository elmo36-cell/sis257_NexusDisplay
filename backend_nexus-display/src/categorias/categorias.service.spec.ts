import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { CategoriasService } from './categorias.service';
import { Categoria } from './entities/categoria.entity';
import { createRepositoryMock } from '../common/testing/mocks';

describe('CategoriasService', () => {
  let service: CategoriasService;
  let repositorio: ReturnType<typeof createRepositoryMock>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoriasService,
        { provide: getRepositoryToken(Categoria), useValue: createRepositoryMock() },
      ],
    }).compile();

    service = module.get<CategoriasService>(CategoriasService);
    repositorio = module.get(getRepositoryToken(Categoria));
  });

  describe('crear', () => {
    it('guarda el registro cuando no existe otro igual', async () => {
      repositorio.findOneBy.mockResolvedValue(null);
      repositorio.save.mockImplementation(async (dato: any) => dato);

      const resultado = await service.crear({ nombre: 'Accesorios' } as any);

      expect(repositorio.findOneBy).toHaveBeenCalledWith({ nombre: 'Accesorios' });
      expect(resultado.nombre).toBe('Accesorios');
      expect(repositorio.save).toHaveBeenCalled();
    });

    it('lanza ConflictException si el registro ya existe', async () => {
      repositorio.findOneBy.mockResolvedValue({ id: 1 });

      await expect(service.crear({ nombre: 'Accesorios' } as any)).rejects.toThrow(
        'La categoría ya existe',
      );
      expect(repositorio.save).not.toHaveBeenCalled();
    });

    it('el error de duplicado es ConflictException', async () => {
      repositorio.findOneBy.mockResolvedValue({ id: 1 });

      await expect(service.crear({ nombre: 'Accesorios' } as any)).rejects.toBeInstanceOf(
        ConflictException,
      );
    });
  });

  describe('listar', () => {
    it('devuelve los registros del repositorio', async () => {
      const filas = [{ id: 1 }, { id: 2 }];
      repositorio.find.mockResolvedValue(filas);

      await expect(service.listar()).resolves.toBe(filas);
    });
  });

  describe('obtenerPorId', () => {
    it('devuelve el registro cuando existe', async () => {
      const fila = { id: 5 };
      repositorio.findOneBy.mockResolvedValue(fila);

      await expect(service.obtenerPorId(5)).resolves.toBe(fila);
    });

    it('lanza NotFoundException cuando no existe', async () => {
      repositorio.findOneBy.mockResolvedValue(null);

      await expect(service.obtenerPorId(99)).rejects.toThrow(
        'La categoría no existe',
      );
      await expect(service.obtenerPorId(99)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('actualizar', () => {
    it('guarda los cambios sobre el registro encontrado', async () => {
      const fila: any = { id: 3, nombre: 'Accesorios' };
      repositorio.findOneBy.mockResolvedValue(fila);
      repositorio.save.mockImplementation(async (dato: any) => dato);

      const resultado = await service.actualizar(3, { nombre: 'Nuevo' } as any);

      expect(resultado.nombre).toBe('Nuevo');
      expect(repositorio.save).toHaveBeenCalledWith(fila);
    });
  });

  describe('eliminar', () => {
    it('hace soft delete del registro existente', async () => {
      const fila = { id: 7 };
      repositorio.findOneBy.mockResolvedValue(fila);
      repositorio.softRemove.mockResolvedValue(fila);

      await expect(service.eliminar(7)).resolves.toBe(fila);
      expect(repositorio.softRemove).toHaveBeenCalledWith(fila);
    });

    it('no elimina si el registro no existe', async () => {
      repositorio.findOneBy.mockResolvedValue(null);

      await expect(service.eliminar(99)).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(repositorio.softRemove).not.toHaveBeenCalled();
    });
  });
});
