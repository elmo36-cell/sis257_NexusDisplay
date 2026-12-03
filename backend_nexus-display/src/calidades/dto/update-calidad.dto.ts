import { PartialType } from '@nestjs/swagger';
import { CreateCalidadDto } from './create-calidad.dto';

export class UpdateCalidadDto extends PartialType(CreateCalidadDto) {}
