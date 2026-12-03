import { Test, TestingModule } from '@nestjs/testing';
import { ProveedoresController } from './proveedores.controller';
import { ProveedoresService } from './proveedores.service';
import { createServiceMock } from '../common/testing/mocks';

describe('ProveedoresController', () => {
  let controller: ProveedoresController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProveedoresController],
      providers: [{ provide: ProveedoresService, useValue: createServiceMock() }],
    }).compile();

    controller = module.get<ProveedoresController>(ProveedoresController);
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });
});
