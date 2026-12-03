import { Test, TestingModule } from '@nestjs/testing';
import { DetallesCompraController } from './detalles-compra.controller';
import { DetallesCompraService } from './detalles-compra.service';
import { createServiceMock } from '../common/testing/mocks';

describe('DetallesCompraController', () => {
  let controller: DetallesCompraController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DetallesCompraController],
      providers: [{ provide: DetallesCompraService, useValue: createServiceMock() }],
    }).compile();

    controller = module.get<DetallesCompraController>(DetallesCompraController);
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });
});
