import { Test, TestingModule } from '@nestjs/testing';
import { VentasController } from './ventas.controller';
import { VentasService } from './ventas.service';
import { createServiceMock } from '../common/testing/mocks';

describe('VentasController', () => {
  let controller: VentasController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [VentasController],
      providers: [{ provide: VentasService, useValue: createServiceMock() }],
    }).compile();

    controller = module.get<VentasController>(VentasController);
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });
});
