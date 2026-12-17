import {  describe,  beforeAll,  beforeEach,  afterAll,  it,  expect,} from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PersonaService } from './persona.service';
import { Persona } from './entities/persona.entity';
import { CreatePersonaDto } from './dto/create-persona.dto';
import { ConflictException } from '@nestjs/common/exceptions/index.js';

describe('PersonaService - Integracion', () => {
  let modulo: TestingModule;
  let service: PersonaService;
  let repo: Repository<Persona>;

  // Datos de prueba
  const ejemplo = (): CreatePersonaDto => ({
    nombres: 'Daniel',
    apellidos: 'Guaman',
    identificacion: '1752756369',
    correo: 'daniel.ejemplo@ejemplo.com',
    telefono: '0991234567',
  });

  // Configuracion del entorno de pruebas
  beforeAll(async () => {
    const password = process.env.DB_TEST_PASSWORD;

    if (!password) {
      throw new Error('Falta DB_TEST_PASSWORD');
    }

    modulo = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'postgres',
          host: '127.0.0.1',
          port: 5435,
          username: 'biblioteca_test',
          password,
          database: 'biblioteca_test_db',
          entities: [Persona],
          synchronize: true,
          retryAttempts: 1,
        }),
        TypeOrmModule.forFeature([Persona]),
      ],
      providers: [PersonaService],
    }).compile();

    service = modulo.get<PersonaService>(PersonaService);
    repo = modulo.get<Repository<Persona>>(getRepositoryToken(Persona),);
  }, 30000);

  // Limpiar las tablas relacionadas antes de cada caso.
  // CASCADE elimina tambien las filas de usuario (y usuario_rol) que referencian a persona.
  const limpiarTablas = () =>
    repo.manager.query('TRUNCATE TABLE "persona" RESTART IDENTITY CASCADE');

  beforeEach(async () => {
    await limpiarTablas();
  });

  // Limpiar y cerrar la conexion
  afterAll(async () => {
    if (modulo) {
      try {
        await limpiarTablas();
      } finally {
        await modulo.close();
      }
    }
  });

  // I01: Escenario positivo
  it('I01: guarda persona en PostgreSQL', async () => {
    const dto = ejemplo();
    const resultado = await service.create(dto);
    const guardado = await repo.findOneBy({
      id_persona: resultado.id_persona,
    });

    expect(resultado.id_persona).toBeDefined();
    expect(guardado).not.toBeNull();
    expect(guardado).toMatchObject(dto);
    expect(await repo.count()).toBe(1);
  });

  // I02: Escenario negativo
  it('I02: error por identificacion duplicada', async () => {
    const dto = ejemplo();

    await service.create(dto);

    const duplicado = {
      ...dto,
      nombres: 'Maria',
      correo: 'maria@example.com',
    };

    await expect(service.create(duplicado)).rejects.toThrow(ConflictException);

    expect(await repo.count()).toBe(1);
  });
});