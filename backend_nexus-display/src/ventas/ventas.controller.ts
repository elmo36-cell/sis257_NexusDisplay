import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Req,
  ParseIntPipe,
} from '@nestjs/common';

import { VentasService } from './ventas.service';
import { CreateVentaDto } from './dto/create-venta.dto';
import { UpdateVentaDto } from './dto/update-venta.dto';

import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolNombre } from '../usuarios/enums/rol-nombre.enum';

@ApiTags('ventas')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('ventas')
export class VentasController {
  constructor(private readonly ventasService: VentasService) {}

  // Registrar una venta.
  @Roles(RolNombre.ADMIN, RolNombre.VENDEDOR, RolNombre.CLIENTE)
  @Post()
  crear(@Body() datosVenta: CreateVentaDto, @Req() req: any) {
    const idUsuarioFinal = Number(req.user.id);

    const idAlmacenFinal =
      req.user.rol === RolNombre.VENDEDOR
        ? Number(req.user.idAlmacen)
        : datosVenta.idAlmacen;

    return this.ventasService.crear(
      {
        ...datosVenta,
        idUsuario: idUsuarioFinal,
        idAlmacen: idAlmacenFinal,
      },
      req.user,
    );
  }

  // Listar ventas según el rol del usuario.
  @Roles(RolNombre.ADMIN, RolNombre.VENDEDOR, RolNombre.CLIENTE)
  @Get()
  listar(@Req() req: any) {
    return this.ventasService.listar(req.user);
  }

  // Consultar una venta específica.
  @Roles(RolNombre.ADMIN, RolNombre.VENDEDOR, RolNombre.CLIENTE)
  @Get(':id')
  obtenerPorId(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.ventasService.obtenerPorId(id, req.user);
  }

  // Actualizar una venta.
  @Roles(RolNombre.ADMIN, RolNombre.VENDEDOR)
  @Patch(':id')
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() datosVenta: UpdateVentaDto,
    @Req() req: any,
  ) {
    return this.ventasService.actualizar(id, datosVenta, req.user);
  }

  // Solo el administrador puede anular ventas.
  @Roles(RolNombre.ADMIN)
  @Delete(':id')
  eliminar(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.ventasService.eliminar(id, req.user);
  }
}
