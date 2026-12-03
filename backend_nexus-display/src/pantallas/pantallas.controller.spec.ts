import { Test, TestingModule } from '@nestjs/testing';
import { PantallasController } from './pantallas.controller';
import { PantallasService } from './pantallas.service';
import { createServiceMock } from '../common/testing/mocks';

describe('PantallasController', () => {
  let controller: PantallasController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PantallasController],
      providers: [{ provide: PantallasService, useValue: createServiceMock() }],
    }).compile();

    controller = module.get<PantallasController>(PantallasController);
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });
});
