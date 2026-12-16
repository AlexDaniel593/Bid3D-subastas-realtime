import { Test, TestingModule } from '@nestjs/testing';
import { UsuarioService } from './usuario.service';
import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import { Usuario } from './entities/usuario.entity';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';

describe('UsuarioService', () => {
  let service: UsuarioService;

  let repo: {
    create: jest.Mock<(dto: CreateUsuarioDto) => Usuario>;
    save: jest.Mock<(usuario: Usuario) => Promise<Usuario>>;
    find: jest.Mock<(options?: unknown) => Promise<Usuario[]>>;
    findOneBy: jest.Mock<
      (where: { id_usuario: string }) => Promise<Usuario | null>
    >;
    remove: jest.Mock<(usuario: Usuario) => Promise<Usuario>>;
  };

  const ejemplo = (): Usuario => ({
    id_usuario: '550e8400-e29b-41d4-a716-446655440000',
    id_persona: '550e8400-e29b-41d4-a716-446655440001',
    username: 'dguaman',
    password_hash: '$2b$10$hashDeEjemplo',
    estado: true,
    fecha_creacion: new Date('2026-01-01T00:00:00.000Z'),
  });

  beforeEach(async () => {
    repo = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
      findOneBy: jest.fn(),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsuarioService,
        {
          provide: getRepositoryToken(Usuario),
          useValue: repo,
        },
      ],
    }).compile();

    service = module.get<UsuarioService>(UsuarioService);
  });

  it('C01: crea y guarda un usuario', async () => {
    // Arrange
    const usuario = ejemplo();
    const dto: CreateUsuarioDto = {
      id_persona: usuario.id_persona,
      username: usuario.username,
      password_hash: usuario.password_hash,
      estado: usuario.estado,
    };
    repo.create.mockReturnValue(usuario);
    repo.save.mockResolvedValue(usuario);

    // Act
    const result = await service.create(dto);

    // Assert
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(usuario);
    expect(result).toEqual(usuario);
  });

  it('C02: lanza ConflictException si el username o la persona ya existen (codigo 23505)', async () => {
    // Arrange
    const usuario = ejemplo();
    const dto: CreateUsuarioDto = {
      id_persona: usuario.id_persona,
      username: usuario.username,
      password_hash: usuario.password_hash,
    };
    const pgError = Object.assign(
      new QueryFailedError(
        'INSERT INTO usuario',
        [],
        new Error('duplicate key'),
      ),
      { driverError: { code: '23505' } },
    );
    repo.create.mockReturnValue(usuario);
    repo.save.mockRejectedValue(pgError);

    // Act & Assert
    await expect(service.create(dto)).rejects.toThrow(ConflictException);
  });

  it('C03: lanza BadRequestException si la persona no existe (codigo 23503)', async () => {
    // Arrange
    const usuario = ejemplo();
    const dto: CreateUsuarioDto = {
      id_persona: usuario.id_persona,
      username: usuario.username,
      password_hash: usuario.password_hash,
    };
    const pgError = Object.assign(
      new QueryFailedError('INSERT INTO usuario', [], new Error('foreign key')),
      { driverError: { code: '23503' } },
    );
    repo.create.mockReturnValue(usuario);
    repo.save.mockRejectedValue(pgError);

    // Act & Assert
    await expect(service.create(dto)).rejects.toThrow(BadRequestException);
  });

  it('C04: relanza error generico de base de datos al crear', async () => {
    // Arrange
    const usuario = ejemplo();
    const dto: CreateUsuarioDto = {
      id_persona: usuario.id_persona,
      username: usuario.username,
      password_hash: usuario.password_hash,
    };
    repo.create.mockReturnValue(usuario);
    repo.save.mockRejectedValue(new Error('Fallo de conexion'));

    // Act & Assert
    await expect(service.create(dto)).rejects.toThrow('Fallo de conexion');
  });

  it('C05: retorna el listado de usuarios ordenados por username', async () => {
    // Arrange
    const lista = [ejemplo()];
    repo.find.mockResolvedValue(lista);

    // Act
    const result = await service.findAll();

    // Assert
    expect(repo.find).toHaveBeenCalledWith({ order: { username: 'ASC' } });
    expect(result).toEqual(lista);
  });

  it('C06: retorna un arreglo vacio cuando no existen usuarios', async () => {
    // Arrange
    repo.find.mockResolvedValue([]);

    // Act
    const result = await service.findAll();

    // Assert
    expect(result).toEqual([]);
  });

  it('C07: rechaza un ID que no existe', async () => {
    // Arrange
    const idInexistente = '550e8400-e29b-41d4-a716-446655449999';
    repo.findOneBy.mockResolvedValue(null);

    // Act & Assert
    await expect(service.findOne(idInexistente)).rejects.toThrow(
      NotFoundException,
    );
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_usuario: idInexistente });
  });

  it('C08: retorna un usuario cuando el UUID existe', async () => {
    // Arrange
    const usuario = ejemplo();
    repo.findOneBy.mockResolvedValue(usuario);

    // Act
    const result = await service.findOne(usuario.id_usuario);

    // Assert
    expect(repo.findOneBy).toHaveBeenCalledWith({
      id_usuario: usuario.id_usuario,
    });
    expect(result).toEqual(usuario);
  });

  it('C09: actualiza los datos de un usuario existente', async () => {
    // Arrange
    const usuario = ejemplo();
    const dto: UpdateUsuarioDto = { estado: false };
    const usuarioActualizado: Usuario = { ...usuario, ...dto };
    repo.findOneBy.mockResolvedValue(usuario);
    repo.save.mockResolvedValue(usuarioActualizado);

    // Act
    const result = await service.update(usuario.id_usuario, dto);

    // Assert
    expect(repo.findOneBy).toHaveBeenCalledWith({
      id_usuario: usuario.id_usuario,
    });
    expect(repo.save).toHaveBeenCalledWith(usuarioActualizado);
    expect(result.estado).toBe(false);
  });

  it('C10: lanza NotFoundException al intentar actualizar un UUID inexistente', async () => {
    // Arrange
    const idInexistente = '550e8400-e29b-41d4-a716-446655449999';
    repo.findOneBy.mockResolvedValue(null);

    // Act & Assert
    await expect(
      service.update(idInexistente, { estado: false }),
    ).rejects.toThrow(NotFoundException);
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('C11: lanza ConflictException si falla la actualizacion por username duplicado', async () => {
    // Arrange
    const usuario = ejemplo();
    const pgError = Object.assign(
      new QueryFailedError('UPDATE usuario', [], new Error('duplicate key')),
      { driverError: { code: '23505' } },
    );
    repo.findOneBy.mockResolvedValue(usuario);
    repo.save.mockRejectedValue(pgError);

    // Act & Assert
    await expect(
      service.update(usuario.id_usuario, { username: 'otroUsuario' }),
    ).rejects.toThrow(ConflictException);
    expect(repo.findOneBy).toHaveBeenCalledWith({
      id_usuario: usuario.id_usuario,
    });
    expect(repo.save).toHaveBeenCalledWith({
      ...usuario,
      username: 'otroUsuario',
    });
  });

  it('C12: elimina un usuario existente correctamente', async () => {
    // Arrange
    const usuario = ejemplo();
    repo.findOneBy.mockResolvedValue(usuario);
    repo.remove.mockResolvedValue(usuario);

    // Act
    const result = await service.remove(usuario.id_usuario);

    // Assert
    expect(repo.findOneBy).toHaveBeenCalledWith({
      id_usuario: usuario.id_usuario,
    });
    expect(repo.remove).toHaveBeenCalledWith(usuario);
    expect(result).toBeUndefined();
  });
});
