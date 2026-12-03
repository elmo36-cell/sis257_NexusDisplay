import { Test, TestingModule } from '@nestjs/testing';
import { MarcasController } from './marcas.controller';
import { MarcasService } from './marcas.service';
import { createServiceMock } from '../common/testing/mocks';

describe('MarcasController', () => {
  let controller: MarcasController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MarcasController],
      providers: [{ provide: MarcasService, useValue: createServiceMock() }],
    }).compile();

    controller = module.get<MarcasController>(MarcasController);
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });
});
