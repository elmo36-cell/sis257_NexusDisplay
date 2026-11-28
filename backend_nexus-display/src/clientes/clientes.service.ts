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

@Injectable()
export class ClientesService {
  constructor(
    @InjectRepository(Cliente)
    private readonly clienteRepository: Repository<Cliente>,
  ) {}

  async create(createClienteDto: CreateClienteDto) {
    const existente = await this.clienteRepository.findOne({
      where: { ci: createClienteDto.ci },
    });

    if (existente) {
      throw new ConflictException('El documento ya está registrado');
    }

    const cliente = this.clienteRepository.create(createClienteDto);

    return await this.clienteRepository.save(cliente);
  }

  async findAll() {
    return await this.clienteRepository.find({
      order: { id: 'DESC' },
    });
  }

  async findOne(id: number) {
    const cliente = await this.clienteRepository.findOneBy({ id });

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

    Object.assign(cliente, updateClienteDto);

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