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
import { Rol } from '../rol/entities/rol.entity';
import { Usuario } from '../usuario/entities/usuario.entity';
import { CreateUsuarioRolDto } from './dto/create-usuario-rol.dto';
import { UsuarioRol } from './entities/usuario-rol.entity';
import { UsuarioRolService } from './usuario-rol.service';

describe('UsuarioRolService - Integracion', () => {
  let modulo: TestingModule;
  let service: UsuarioRolService;
  let usuarioRolRepo: Repository<UsuarioRol>;
  let usuarioRepo: Repository<Usuario>;
  let rolRepo: Repository<Rol>;
  let personaRepo: Repository<Persona>;

  const crearUsuario = async (identificacion: string, username: string) => {
    const persona = await personaRepo.save(
      personaRepo.create({
        nombres: 'Daniel',
        apellidos: 'Guaman',
        identificacion,
        correo: `${identificacion}@ejemplo.com`,
        telefono: '0991234567',
      }),
    );

    return usuarioRepo.save(
      usuarioRepo.create({
        id_persona: persona.id_persona,
        username,
        password_hash: '$2b$10$hashDeEjemplo',
      }),
    );
  };

  const crearRol = (nombre: string) =>
    rolRepo.save(
      rolRepo.create({
        nombre,
        descripcion: 'Rol de prueba',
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
          entities: [Persona, Usuario, Rol, UsuarioRol],
          synchronize: true,
          retryAttempts: 1,
        }),
        TypeOrmModule.forFeature([UsuarioRol, Usuario, Rol, Persona]),
      ],
      providers: [UsuarioRolService],
    }).compile();

    service = modulo.get<UsuarioRolService>(UsuarioRolService);
    usuarioRolRepo = modulo.get<Repository<UsuarioRol>>(
      getRepositoryToken(UsuarioRol),
    );
    usuarioRepo = modulo.get<Repository<Usuario>>(getRepositoryToken(Usuario));
    rolRepo = modulo.get<Repository<Rol>>(getRepositoryToken(Rol));
    personaRepo = modulo.get<Repository<Persona>>(getRepositoryToken(Persona));
  }, 30000);

  const limpiarTablas = () =>
    usuarioRolRepo.manager.query(
      'TRUNCATE TABLE "usuario_rol", "usuario", "rol", "persona" RESTART IDENTITY CASCADE',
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

  it('I01: guarda una asignacion usuario-rol en PostgreSQL', async () => {
    const usuario = await crearUsuario('1752756369', 'dguaman');
    const rol = await crearRol('ADMINISTRADOR');
    const dto: CreateUsuarioRolDto = {
      id_usuario: usuario.id_usuario,
      id_rol: rol.id_rol,
    };

    const resultado = await service.create(dto);
    const guardado = await usuarioRolRepo.findOneBy({
      id_usuario_rol: resultado.id_usuario_rol,
    });

    expect(resultado.id_usuario_rol).toBeDefined();
    expect(guardado).not.toBeNull();
    expect(guardado).toMatchObject(dto);
    expect(await usuarioRolRepo.count()).toBe(1);
  });

  it('I02: rechaza una asignacion duplicada con ConflictException', async () => {
    const usuario = await crearUsuario('1752756369', 'dguaman');
    const rol = await crearRol('ADMINISTRADOR');

    await service.create({
      id_usuario: usuario.id_usuario,
      id_rol: rol.id_rol,
    });

    await expect(
      service.create({
        id_usuario: usuario.id_usuario,
        id_rol: rol.id_rol,
      }),
    ).rejects.toThrow(ConflictException);

    expect(await usuarioRolRepo.count()).toBe(1);
  });

  it('I03: rechaza un rol inexistente con BadRequestException', async () => {
    const usuario = await crearUsuario('1752756369', 'dguaman');

    await expect(
      service.create({
        id_usuario: usuario.id_usuario,
        id_rol: '550e8400-e29b-41d4-a716-446655449999',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(await usuarioRolRepo.count()).toBe(0);
  });
});
