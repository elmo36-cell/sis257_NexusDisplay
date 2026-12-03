import { Test, TestingModule } from '@nestjs/testing';
import { ModelosController } from './modelos.controller';
import { ModelosService } from './modelos.service';
import { createServiceMock } from '../common/testing/mocks';

describe('ModelosController', () => {
  let controller: ModelosController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ModelosController],
      providers: [{ provide: ModelosService, useValue: createServiceMock() }],
    }).compile();

    controller = module.get<ModelosController>(ModelosController);
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });
});
