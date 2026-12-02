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

  async create(
    createClienteDto: CreateClienteDto,
    idAlmacen: number | null = null,
  ) {
    const existente = await this.clienteRepository.findOne({
      where: { ci: createClienteDto.ci },
    });

    if (existente) {
      throw new ConflictException('El documento ya está registrado');
    }

    const cliente = this.clienteRepository.create({
      ...createClienteDto,
      idAlmacen,
    });

    return await this.clienteRepository.save(cliente);
  }

  async findAll() {
    return await this.clienteRepository.find({
      relations: { usuario: true },
      order: { id: 'DESC' },
    });
  }

  /**
   * Devuelvo solo el cliente vinculado a la cuenta autenticada. Lo usa el POS
   * cuando entra un usuario CLIENTE: necesita sus datos para la venta, pero no
   * debe ver la cartera completa.
   */
  async buscarPorUsuario(idUsuario: number) {
    const cliente = await this.clienteRepository.findOne({
      where: { usuario: { id: idUsuario } },
    });

    if (!cliente) {
      throw new NotFoundException(
        'Esta cuenta no tiene un cliente vinculado',
      );
    }

    return cliente;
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
