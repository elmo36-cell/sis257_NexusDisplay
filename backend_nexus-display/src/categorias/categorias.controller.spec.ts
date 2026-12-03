import { Test, TestingModule } from '@nestjs/testing';
import { CategoriasController } from './categorias.controller';
import { CategoriasService } from './categorias.service';
import { createServiceMock } from '../common/testing/mocks';

describe('CategoriasController', () => {
  let controller: CategoriasController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CategoriasController],
      providers: [{ provide: CategoriasService, useValue: createServiceMock() }],
    }).compile();

    controller = module.get<CategoriasController>(CategoriasController);
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });
});
