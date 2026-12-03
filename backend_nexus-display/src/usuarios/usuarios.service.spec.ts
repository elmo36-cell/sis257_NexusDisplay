import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { NotFoundException } from '@nestjs/common';
import { UsuariosService } from './usuarios.service';
import { Usuario } from './entities/usuario.entity';
import { Cliente } from '../clientes/entities/cliente.entity';
import {
  createDataSourceMock,
  createQueryBuilderMock,
  createRepositoryMock,
} from '../common/testing/mocks';

describe('UsuariosService', () => {
  let service: UsuariosService;
  let repoUsuarios: ReturnType<typeof createRepositoryMock>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsuariosService,
        {
          provide: getRepositoryToken(Usuario),
          useValue: createRepositoryMock(),
        },
        {
          provide: getRepositoryToken(Cliente),
          useValue: createRepositoryMock(),
        },
        { provide: DataSource, useValue: createDataSourceMock() },
      ],
    }).compile();

    service = module.get<UsuariosService>(UsuariosService);
    repoUsuarios = module.get(getRepositoryToken(Usuario));
  });

  describe('validarUsuario', () => {
    it('busca por nombre de usuario e incluye la clave', async () => {
      const qb = createQueryBuilderMock();
      qb.getOne.mockResolvedValue({ id: 1, nombreUsuario: 'admin' });
      repoUsuarios.createQueryBuilder.mockReturnValue(qb);

      const usuario = await service.validarUsuario('  admin  ');

      expect(repoUsuarios.createQueryBuilder).toHaveBeenCalledWith('usuario');
      expect(qb.where).toHaveBeenCalledWith(
        'usuario.nombreUsuario = :nombreUsuario',
        { nombreUsuario: 'admin' },
      );
      expect(usuario?.id).toBe(1);
    });

    it('devuelve null cuando el usuario no existe', async () => {
      const qb = createQueryBuilderMock();
      qb.getOne.mockResolvedValue(null);
      repoUsuarios.createQueryBuilder.mockReturnValue(qb);

      await expect(service.validarUsuario('nadie')).resolves.toBeNull();
    });
  });

  describe('obtenerPorId', () => {
    it('lanza NotFoundException cuando no existe', async () => {
      repoUsuarios.findOneBy.mockResolvedValue(null);

      await expect(service.obtenerPorId(99)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('devuelve el usuario cuando existe', async () => {
      const usuario = { id: 3 };
      repoUsuarios.findOneBy.mockResolvedValue(usuario);

      await expect(service.obtenerPorId(3)).resolves.toBe(usuario);
    });
  });

  describe('listar', () => {
    it('devuelve los usuarios ordenados por id', async () => {
      const filas = [{ id: 1 }, { id: 2 }];
      repoUsuarios.find.mockResolvedValue(filas);

      await expect(service.listar()).resolves.toBe(filas);
      expect(repoUsuarios.find).toHaveBeenCalledWith({
        order: { id: 'ASC' },
      });
    });
  });

  describe('eliminar', () => {
    it('hace soft delete del usuario', async () => {
      const usuario = { id: 4 };
      repoUsuarios.findOneBy.mockResolvedValue(usuario);
      repoUsuarios.softRemove.mockResolvedValue(usuario);

      await expect(service.eliminar(4)).resolves.toBe(usuario);
      expect(repoUsuarios.softRemove).toHaveBeenCalledWith(usuario);
    });
  });
});
