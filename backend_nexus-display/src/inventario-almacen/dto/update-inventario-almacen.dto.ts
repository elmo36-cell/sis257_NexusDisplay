import { PartialType } from '@nestjs/swagger';
import { CreateInventarioAlmacenDto } from './create-inventario-almacen.dto';

export class UpdateInventarioAlmacenDto extends PartialType(CreateInventarioAlmacenDto) {}
