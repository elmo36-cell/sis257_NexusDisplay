import { Test, TestingModule } from '@nestjs/testing';
import { CalidadesController } from './calidades.controller';
import { CalidadesService } from './calidades.service';
import { createServiceMock } from '../common/testing/mocks';

describe('CalidadesController', () => {
  let controller: CalidadesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CalidadesController],
      providers: [{ provide: CalidadesService, useValue: createServiceMock() }],
    }).compile();

    controller = module.get<CalidadesController>(CalidadesController);
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });
});
