import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  ValidateNested,
} from 'class-validator';
import { CreateDetalleVentaDto } from '../../detalles-venta/dto/create-detalle-venta.dto';
import { TipoPago } from '../enums/tipo-pago.enum';

export class CreateVentaDto {
  @ApiProperty({ required: false, example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNotEmpty({ message: 'El ID del usuario es obligatorio' })
  @IsInt({ message: 'El ID del usuario debe ser un número entero' })
  @IsPositive({ message: 'El ID del usuario debe ser un número positivo' })
  readonly idUsuario?: number;

  @ApiProperty()
  @Type(() => Number)
  @IsNotEmpty({ message: 'El ID del almacén es obligatorio' })
  @IsInt({ message: 'El ID del almacén debe ser un número entero' })
  @IsPositive({ message: 'El ID del almacén debe ser un número positivo' })
  readonly idAlmacen: number;

  @ApiProperty({ required: false, nullable: true, example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'El ID del Cliente debe ser un número entero' })
  @IsPositive({ message: 'El ID del Cliente debe ser un número positivo' })
  readonly idCliente?: number | null;

  @ApiProperty({ enum: TipoPago, required: false, default: TipoPago.EFECTIVO })
  @IsOptional()
  @IsEnum(TipoPago, {
    message:
      'El tipo de pago debe ser: EFECTIVO, QR / YAPE, TRANSFERENCIA BANCARIA o TARJETA',
  })
  @Transform(({ value }): string | undefined =>
    typeof value === 'string' ? value.trim() : value,
  )
  readonly tipoPago?: TipoPago;

  @ApiProperty({ type: [CreateDetalleVentaDto] })
  @IsArray({ message: 'Los detalles deben ser un arreglo' })
  @ArrayMinSize(1, { message: 'La venta debe incluir al menos una pantalla' })
  @ValidateNested({ each: true })
  @Type(() => CreateDetalleVentaDto)
  readonly detalles: CreateDetalleVentaDto[];
}
