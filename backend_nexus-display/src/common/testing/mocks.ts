/* Utilidades compartidas para las pruebas unitarias.
   Mismo enfoque que demo_nest: los servicios se prueban con un repositorio
   falso y los controladores con un servicio falso, para no tocar PostgreSQL. */

export const createRepositoryMock = () => ({
  find: jest.fn(),
  findBy: jest.fn(),
  findOne: jest.fn(),
  findOneBy: jest.fn(),
  findAndCount: jest.fn(),
  save: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  remove: jest.fn(),
  softRemove: jest.fn(),
  count: jest.fn(),
  createQueryBuilder: jest.fn(),
});

export const createQueryBuilderMock = () => ({
  select: jest.fn().mockReturnThis(),
  addSelect: jest.fn().mockReturnThis(),
  where: jest.fn().mockReturnThis(),
  andWhere: jest.fn().mockReturnThis(),
  orWhere: jest.fn().mockReturnThis(),
  innerJoin: jest.fn().mockReturnThis(),
  leftJoin: jest.fn().mockReturnThis(),
  orderBy: jest.fn().mockReturnThis(),
  addOrderBy: jest.fn().mockReturnThis(),
  groupBy: jest.fn().mockReturnThis(),
  skip: jest.fn().mockReturnThis(),
  take: jest.fn().mockReturnThis(),
  setParameters: jest.fn().mockReturnThis(),
  getOne: jest.fn(),
  getMany: jest.fn(),
  getManyAndCount: jest.fn(),
  getRawOne: jest.fn(),
  getRawMany: jest.fn(),
});

export const createQueryRunnerMock = () => {
  const manager = {
    createQueryBuilder: jest.fn(),
    findOne: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    softRemove: jest.fn(),
  };

  return {
    connect: jest.fn(),
    startTransaction: jest.fn(),
    commitTransaction: jest.fn(),
    rollbackTransaction: jest.fn(),
    release: jest.fn(),
    manager,
  };
};

export const createDataSourceMock = () => ({
  transaction: jest.fn(),
  query: jest.fn(),
  getRepository: jest.fn(() => createRepositoryMock()),
  createQueryRunner: jest.fn(),
});

export const createServiceMock = () => ({
  crear: jest.fn(),
  listar: jest.fn(),
  obtenerPorId: jest.fn(),
  actualizar: jest.fn(),
  eliminar: jest.fn(),
  create: jest.fn(),
  findAll: jest.fn(),
  findOne: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
});
