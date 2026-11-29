import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Cliente } from './entities/cliente.entity';
import { CreateClienteDto } from './dto/create-cliente.dto';
import { UpdateClienteDto } from './dto/update-cliente.dto';
import { Usuario } from '../usuarios/entities/usuario.entity';

@Injectable()
export class ClientesService {
  constructor(
    @InjectRepository(Cliente)
    private readonly clienteRepository: Repository<Cliente>,

    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,
  ) {}

  async create(createClienteDto: CreateClienteDto) {
    const existente = await this.clienteRepository.findOne({
      where: { ci: createClienteDto.ci },
    });

    if (existente) {
      throw new ConflictException('El documento ya está registrado');
    }

    let usuario: Usuario | null = null;

    if (createClienteDto.idUsuario != null) {
      usuario = await this.usuarioRepository.findOne({
        where: { id: createClienteDto.idUsuario },
      });

      if (!usuario) {
        throw new NotFoundException('El usuario vinculado no existe');
      }

      const clienteVinculado = await this.clienteRepository.findOne({
        where: { usuario: { id: usuario.id } },
      });

      if (clienteVinculado) {
        throw new ConflictException(
          'Este usuario ya está vinculado a otro cliente',
        );
      }
    }

    const datosCliente = { ...createClienteDto };
    delete datosCliente.idUsuario;

    const cliente = this.clienteRepository.create({
      ...datosCliente,
      usuario,
    });

    return await this.clienteRepository.save(cliente);
  }

  async findAll() {
    return await this.clienteRepository.find({
      relations: { usuario: true },
      order: { id: 'DESC' },
    });
  }

  async findOne(id: number) {
    const cliente = await this.clienteRepository.findOne({
      where: { id },
      relations: { usuario: true },
    });

    if (!cliente) {
      throw new NotFoundException('Cliente no encontrado');
    }

    return cliente;
  }

  async update(id: number, updateClienteDto: UpdateClienteDto) {
    const cliente = await this.findOne(id);

    if (updateClienteDto.ci) {
      const existente = await this.clienteRepository.findOne({
        where: { ci: updateClienteDto.ci },
      });

      if (existente && existente.id !== id) {
        throw new ConflictException('El documento ya está registrado');
      }
    }

    if (updateClienteDto.idUsuario !== undefined) {
      if (updateClienteDto.idUsuario === null) {
        cliente.usuario = null;
      } else {
        const usuario = await this.usuarioRepository.findOne({
          where: { id: updateClienteDto.idUsuario },
        });

        if (!usuario) {
          throw new NotFoundException('El usuario vinculado no existe');
        }

        const clienteVinculado = await this.clienteRepository.findOne({
          where: { usuario: { id: usuario.id } },
        });

        if (clienteVinculado && clienteVinculado.id !== id) {
          throw new ConflictException(
            'Este usuario ya está vinculado a otro cliente',
          );
        }

        cliente.usuario = usuario;
      }
    }

    const datosCliente = { ...updateClienteDto };
    delete datosCliente.idUsuario;

    Object.assign(cliente, datosCliente);

    return await this.clienteRepository.save(cliente);
  }

  async remove(id: number) {
    const cliente = await this.findOne(id);

    await this.clienteRepository.softRemove(cliente);

    return {
      mensaje: 'Cliente eliminado correctamente',
    };
  }
}
