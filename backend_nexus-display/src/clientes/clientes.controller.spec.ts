import { Test, TestingModule } from '@nestjs/testing';
import { ClientesController } from './clientes.controller';
import { ClientesService } from './clientes.service';
import { createServiceMock } from '../common/testing/mocks';

describe('ClientesController', () => {
  let controller: ClientesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ClientesController],
      providers: [{ provide: ClientesService, useValue: createServiceMock() }],
    }).compile();

    controller = module.get<ClientesController>(ClientesController);
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });
});
