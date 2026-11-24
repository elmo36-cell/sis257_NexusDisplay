import { Module } from '@nestjs/common';
import { VentasService } from './ventas.service';
import { VentasController } from './ventas.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Venta } from './entities/venta.entity';
import { Cliente } from '../clientes/entities/cliente.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Venta, Cliente])],
  controllers: [VentasController],
  providers: [VentasService],
  exports: [VentasService, TypeOrmModule],
})
export class VentasModule {}