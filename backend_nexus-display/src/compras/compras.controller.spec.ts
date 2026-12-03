import { Test, TestingModule } from '@nestjs/testing';
import { ComprasController } from './compras.controller';
import { ComprasService } from './compras.service';
import { createServiceMock } from '../common/testing/mocks';

describe('ComprasController', () => {
  let controller: ComprasController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ComprasController],
      providers: [{ provide: ComprasService, useValue: createServiceMock() }],
    }).compile();

    controller = module.get<ComprasController>(ComprasController);
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });
});
