import { Test, TestingModule } from '@nestjs/testing';
import { InventarioAlmacenController } from './inventario-almacen.controller';
import { InventarioAlmacenService } from './inventario-almacen.service';
import { createServiceMock } from '../common/testing/mocks';

describe('InventarioAlmacenController', () => {
  let controller: InventarioAlmacenController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [InventarioAlmacenController],
      providers: [{ provide: InventarioAlmacenService, useValue: createServiceMock() }],
    }).compile();

    controller = module.get<InventarioAlmacenController>(InventarioAlmacenController);
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });
});
