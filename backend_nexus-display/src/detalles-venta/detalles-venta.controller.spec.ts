import { Test, TestingModule } from '@nestjs/testing';
import { DetallesVentaController } from './detalles-venta.controller';
import { DetallesVentaService } from './detalles-venta.service';
import { createServiceMock } from '../common/testing/mocks';

describe('DetallesVentaController', () => {
  let controller: DetallesVentaController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DetallesVentaController],
      providers: [{ provide: DetallesVentaService, useValue: createServiceMock() }],
    }).compile();

    controller = module.get<DetallesVentaController>(DetallesVentaController);
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });
});
