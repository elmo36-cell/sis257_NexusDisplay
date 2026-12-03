import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  ValidateNested,
} from 'class-validator';
import { CreateDetalleCompraDto } from '../../detalles-compra/dto/create-detalle-compra.dto';

export class CreateCompraDto {
  @ApiProperty({ example: 1 })
  @IsNotEmpty({ message: 'El ID del proveedor es obligatorio' })
  @IsInt({ message: 'El ID del proveedor debe ser un número entero' })
  @IsPositive({ message: 'El ID del proveedor debe ser un número positivo' })
  readonly idProveedor: number;

  @ApiProperty({ example: 1 })
  @IsNotEmpty({ message: 'El almacén es obligatorio' })
  @IsInt({ message: 'El almacén debe ser de tipo numérico' })
  @IsPositive({ message: 'El almacén debe ser un número positivo' })
  readonly idAlmacen: number;

  @ApiPropertyOptional({ example: '2026-11-18T10:30:00.000Z' })
  @IsOptional()
  @IsDateString({}, { message: 'La fecha debe ser una fecha válida' })
  readonly fecha?: string;

  @ApiProperty({ type: [CreateDetalleCompraDto] })
  @IsArray({ message: 'Los detalles deben ser un arreglo' })
  @ArrayMinSize(1, { message: 'Debe incluir al menos un detalle de compra' })
  @ValidateNested({ each: true })
  @Type(() => CreateDetalleCompraDto)
  readonly detalles: CreateDetalleCompraDto[];
}
