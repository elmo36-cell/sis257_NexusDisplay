import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { UsuariosService } from '../usuarios/usuarios.service';

describe('AuthService', () => {
  let service: AuthService;
  let usuariosService: {
    validarUsuario: jest.Mock;
    registrarCliente: jest.Mock;
    obtenerPorId: jest.Mock;
  };
  let jwtService: { signAsync: jest.Mock };

  const clavePlana = '123456';

  const usuarioBase = () => ({
    id: 1,
    nombreUsuario: 'admin',
    nombre: 'Administrador',
    primerApellido: 'Nexus',
    segundoApellido: null,
    correo: 'admin@nexus.com',
    clave: bcrypt.hashSync(clavePlana, 4),
    activo: true,
    rol: 'ADMIN',
    idAlmacen: null,
  });

  beforeEach(async () => {
    usuariosService = {
      validarUsuario: jest.fn(),
      registrarCliente: jest.fn(),
      obtenerPorId: jest.fn(),
    };
    jwtService = { signAsync: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsuariosService, useValue: usuariosService },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('iniciarSesion', () => {
    it('devuelve el token y el usuario sin la clave cuando las credenciales son correctas', async () => {
      usuariosService.validarUsuario.mockResolvedValue(usuarioBase());
      jwtService.signAsync.mockResolvedValue('token-falso');

      const sesion = await service.iniciarSesion({
        nombreUsuario: 'admin',
        clave: clavePlana,
      } as any);

      expect(sesion.access_token).toBe('token-falso');
      expect(sesion.usuario.nombreUsuario).toBe('admin');
      expect(sesion.usuario.clave).toBeUndefined();
      expect(jwtService.signAsync).toHaveBeenCalled();
    });

    it('rechaza un usuario inexistente', async () => {
      usuariosService.validarUsuario.mockResolvedValue(null);

      await expect(
        service.iniciarSesion({ nombreUsuario: 'nadie', clave: 'x' } as any),
      ).rejects.toThrow('Usuario o clave incorrectos');
    });

    it('rechaza una clave incorrecta', async () => {
      usuariosService.validarUsuario.mockResolvedValue(usuarioBase());

      await expect(
        service.iniciarSesion({
          nombreUsuario: 'admin',
          clave: 'incorrecta',
        } as any),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(jwtService.signAsync).not.toHaveBeenCalled();
    });

    it('rechaza un usuario desactivado aunque la clave sea correcta', async () => {
      usuariosService.validarUsuario.mockResolvedValue({
        ...usuarioBase(),
        activo: false,
      });

      await expect(
        service.iniciarSesion({
          nombreUsuario: 'admin',
          clave: clavePlana,
        } as any),
      ).rejects.toThrow('Usuario o clave incorrectos');
    });
  });

  describe('registro', () => {
    it('crea el cliente y devuelve la sesión iniciada', async () => {
      usuariosService.registrarCliente.mockResolvedValue({
        ...usuarioBase(),
        id: 9,
        nombreUsuario: 'cliente9',
        rol: 'CLIENTE',
      });
      jwtService.signAsync.mockResolvedValue('token-cliente');

      const sesion = await service.registro({} as any);

      expect(sesion.access_token).toBe('token-cliente');
      expect(sesion.usuario.id).toBe(9);
    });
  });

  describe('verificarCargaUtil', () => {
    it('lanza UnauthorizedException si el usuario ya no existe', async () => {
      usuariosService.obtenerPorId.mockRejectedValue(new Error('no existe'));

      await expect(
        service.verificarCargaUtil({ sub: 5 } as any),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('devuelve el usuario cuando sigue existiendo', async () => {
      const usuario = usuarioBase();
      usuariosService.obtenerPorId.mockResolvedValue(usuario);

      await expect(service.verificarCargaUtil({ sub: 1 } as any)).resolves.toBe(
        usuario,
      );
    });
  });
});
