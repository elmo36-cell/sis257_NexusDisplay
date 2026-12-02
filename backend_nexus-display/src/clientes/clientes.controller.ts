import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseIntPipe,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { ClientesService } from './clientes.service';
import { CreateClienteDto } from './dto/create-cliente.dto';
import { UpdateClienteDto } from './dto/update-cliente.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolNombre } from '../usuarios/enums/rol-nombre.enum';

@ApiTags('clientes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RolNombre.ADMIN, RolNombre.VENDEDOR)
@Controller('clientes')
export class ClientesController {
  constructor(private readonly clientesService: ClientesService) {}

  @Post()
  create(@Body() createClienteDto: CreateClienteDto, @Req() req: any) {
    // Si lo registra un vendedor, el cliente queda en su sucursal sin pedirla
    // en el formulario; el admin lo deja sin sucursal asignada.
    const idAlmacen =
      req.user?.rol === RolNombre.VENDEDOR
        ? (Number(req.user?.idAlmacen) || null)
        : null;

    return this.clientesService.create(createClienteDto, idAlmacen);
  }

  @Get()
  findAll() {
    return this.clientesService.findAll();
  }

  // Ruta acotada para el rol CLIENTE: solo su propio registro, nunca la cartera.
  // Va antes de ':id' para que no la capture el parámetro.
  @Roles(RolNombre.CLIENTE)
  @Get('mios')
  misDatos(@Req() req: any) {
    return this.clientesService.buscarPorUsuario(Number(req.user.id));
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.clientesService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateClienteDto: UpdateClienteDto,
  ) {
    return this.clientesService.update(id, updateClienteDto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.clientesService.remove(id);
  }
}