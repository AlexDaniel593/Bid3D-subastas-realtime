import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from '@jest/globals';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Persona } from '../persona/entities/persona.entity';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { Usuario } from './entities/usuario.entity';
import { UsuarioService } from './usuario.service';

describe('UsuarioService - Integracion', () => {
  let modulo: TestingModule;
  let service: UsuarioService;
  let usuarioRepo: Repository<Usuario>;
  let personaRepo: Repository<Persona>;

  const crearPersona = (identificacion: string) =>
    personaRepo.save(
      personaRepo.create({
        nombres: 'Daniel',
        apellidos: 'Guaman',
        identificacion,
        correo: `${identificacion}@ejemplo.com`,
        telefono: '0991234567',
      }),
    );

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
          entities: [Persona, Usuario],
          synchronize: true,
          retryAttempts: 1,
        }),
        TypeOrmModule.forFeature([Usuario, Persona]),
      ],
      providers: [UsuarioService],
    }).compile();

    service = modulo.get<UsuarioService>(UsuarioService);
    usuarioRepo = modulo.get<Repository<Usuario>>(getRepositoryToken(Usuario));
    personaRepo = modulo.get<Repository<Persona>>(getRepositoryToken(Persona));
  }, 30000);

  // Limpiar persona con CASCADE elimina tambien usuario y usuario_rol,
  // evitando conflictos por claves foraneas entre suites.
  const limpiarTablas = () =>
    usuarioRepo.manager.query(
      'TRUNCATE TABLE "persona" RESTART IDENTITY CASCADE',
    );

  beforeEach(async () => {
    await limpiarTablas();
  });

  afterAll(async () => {
    if (modulo) {
      try {
        await limpiarTablas();
      } finally {
        await modulo.close();
      }
    }
  });

  it('I01: guarda un usuario en PostgreSQL', async () => {
    const persona = await crearPersona('1752756369');
    const dto: CreateUsuarioDto = {
      id_persona: persona.id_persona,
      username: 'dguaman',
      password_hash: '$2b$10$hashDeEjemplo',
    };

    const resultado = await service.create(dto);
    const guardado = await usuarioRepo.findOneBy({
      id_usuario: resultado.id_usuario,
    });

    expect(resultado.id_usuario).toBeDefined();
    expect(guardado).not.toBeNull();
    expect(guardado).toMatchObject(dto);
    expect(await usuarioRepo.count()).toBe(1);
  });

  it('I02: rechaza username duplicado con ConflictException', async () => {
    const persona1 = await crearPersona('1752756369');
    const persona2 = await crearPersona('1752756370');

    await service.create({
      id_persona: persona1.id_persona,
      username: 'dguaman',
      password_hash: '$2b$10$hashDeEjemplo',
    });

    await expect(
      service.create({
        id_persona: persona2.id_persona,
        username: 'dguaman',
        password_hash: '$2b$10$otroHash',
      }),
    ).rejects.toThrow(ConflictException);

    expect(await usuarioRepo.count()).toBe(1);
  });

  it('I03: rechaza una persona inexistente con BadRequestException', async () => {
    await expect(
      service.create({
        id_persona: '550e8400-e29b-41d4-a716-446655449999',
        username: 'sinpersona',
        password_hash: '$2b$10$hashDeEjemplo',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(await usuarioRepo.count()).toBe(0);
  });
});
