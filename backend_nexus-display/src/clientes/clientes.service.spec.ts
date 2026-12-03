import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { ClientesService } from './clientes.service';
import { Cliente } from './entities/cliente.entity';
import { createRepositoryMock } from '../common/testing/mocks';

describe('ClientesService', () => {
  let service: ClientesService;
  let repositorio: ReturnType<typeof createRepositoryMock>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClientesService,
        {
          provide: getRepositoryToken(Cliente),
          useValue: createRepositoryMock(),
        },
      ],
    }).compile();

    service = module.get<ClientesService>(ClientesService);
    repositorio = module.get(getRepositoryToken(Cliente));
  });

  describe('create', () => {
    it('registra el cliente con la sucursal recibida', async () => {
      repositorio.findOne.mockResolvedValue(null);
      repositorio.create.mockImplementation((datos: any) => datos);
      repositorio.save.mockImplementation(async (dato: any) => ({
        id: 1,
        ...dato,
      }));

      const resultado = await service.create(
        { ci: '123456', nombre: 'Ana' } as any,
        2,
      );

      expect(repositorio.create).toHaveBeenCalledWith({
        ci: '123456',
        nombre: 'Ana',
        idAlmacen: 2,
      });
      expect(resultado.idAlmacen).toBe(2);
    });

    it('rechaza un documento ya registrado', async () => {
      repositorio.findOne.mockResolvedValue({ id: 9, ci: '123456' });

      await expect(
        service.create({ ci: '123456' } as any),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(repositorio.save).not.toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('devuelve el cliente cuando existe', async () => {
      const cliente = { id: 1, ci: '123456' };
      repositorio.findOne.mockResolvedValue(cliente);

      await expect(service.findOne(1)).resolves.toBe(cliente);
      expect(repositorio.findOne).toHaveBeenCalledWith({
        where: { id: 1 },
        relations: { usuario: true },
      });
    });

    it('lanza NotFoundException cuando no existe', async () => {
      repositorio.findOne.mockResolvedValue(null);

      await expect(service.findOne(99)).rejects.toThrow('Cliente no encontrado');
      await expect(service.findOne(99)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('buscarPorUsuario', () => {
    it('lanza NotFoundException si la cuenta no tiene cliente vinculado', async () => {
      repositorio.findOne.mockResolvedValue(null);

      await expect(service.buscarPorUsuario(5)).rejects.toThrow(
        'Esta cuenta no tiene un cliente vinculado',
      );
    });
  });

  describe('update', () => {
    it('rechaza cambiar el CI por uno de otro cliente', async () => {
      repositorio.findOne
        .mockResolvedValueOnce({ id: 1, ci: '111' })
        .mockResolvedValueOnce({ id: 2, ci: '222' });

      await expect(
        service.update(1, { ci: '222' } as any),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(repositorio.save).not.toHaveBeenCalled();
    });

    it('guarda los cambios cuando el CI no está repetido', async () => {
      const cliente: any = { id: 1, ci: '111', nombre: 'Ana' };
      repositorio.findOne.mockResolvedValue(cliente);
      repositorio.save.mockImplementation(async (dato: any) => dato);

      const resultado = await service.update(1, { nombre: 'Ana María' } as any);

      expect(resultado.nombre).toBe('Ana María');
    });
  });

  describe('remove', () => {
    it('hace soft delete y devuelve el mensaje de confirmación', async () => {
      const cliente = { id: 1 };
      repositorio.findOne.mockResolvedValue(cliente);
      repositorio.softRemove.mockResolvedValue(cliente);

      await expect(service.remove(1)).resolves.toEqual({
        mensaje: 'Cliente eliminado correctamente',
      });
      expect(repositorio.softRemove).toHaveBeenCalledWith(cliente);
    });
  });
});
