import { Test, TestingModule } from '@nestjs/testing';
import { AlmacenesController } from './almacenes.controller';
import { AlmacenesService } from './almacenes.service';
import { createServiceMock } from '../common/testing/mocks';

describe('AlmacenesController', () => {
  let controller: AlmacenesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AlmacenesController],
      providers: [{ provide: AlmacenesService, useValue: createServiceMock() }],
    }).compile();

    controller = module.get<AlmacenesController>(AlmacenesController);
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });
});
