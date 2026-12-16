import { Test, TestingModule } from '@nestjs/testing';
import { UsuarioRolService } from './usuario-rol.service';
import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import { UsuarioRol } from './entities/usuario-rol.entity';
import { CreateUsuarioRolDto } from './dto/create-usuario-rol.dto';
import { UpdateUsuarioRolDto } from './dto/update-usuario-rol.dto';

describe('UsuarioRolService', () => {
  let service: UsuarioRolService;

  let repo: {
    create: jest.Mock<(dto: CreateUsuarioRolDto) => UsuarioRol>;
    save: jest.Mock<(usuarioRol: UsuarioRol) => Promise<UsuarioRol>>;
    find: jest.Mock<(options?: unknown) => Promise<UsuarioRol[]>>;
    findOneBy: jest.Mock<
      (where: { id_usuario_rol: string }) => Promise<UsuarioRol | null>
    >;
    remove: jest.Mock<(usuarioRol: UsuarioRol) => Promise<UsuarioRol>>;
  };

  const ejemplo = (): UsuarioRol => ({
    id_usuario_rol: '550e8400-e29b-41d4-a716-446655440000',
    id_usuario: '550e8400-e29b-41d4-a716-446655440001',
    id_rol: '550e8400-e29b-41d4-a716-446655440002',
    fecha_asignacion: new Date('2026-01-01T00:00:00.000Z'),
    estado: true,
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
        UsuarioRolService,
        {
          provide: getRepositoryToken(UsuarioRol),
          useValue: repo,
        },
      ],
    }).compile();

    service = module.get<UsuarioRolService>(UsuarioRolService);
  });

  it('C01: crea y guarda una asignacion de rol', async () => {
    // Arrange
    const usuarioRol = ejemplo();
    const dto: CreateUsuarioRolDto = {
      id_usuario: usuarioRol.id_usuario,
      id_rol: usuarioRol.id_rol,
      estado: usuarioRol.estado,
    };
    repo.create.mockReturnValue(usuarioRol);
    repo.save.mockResolvedValue(usuarioRol);

    // Act
    const result = await service.create(dto);

    // Assert
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(usuarioRol);
    expect(result).toEqual(usuarioRol);
  });

  it('C02: lanza ConflictException si el rol ya esta asignado (codigo 23505)', async () => {
    // Arrange
    const usuarioRol = ejemplo();
    const dto: CreateUsuarioRolDto = {
      id_usuario: usuarioRol.id_usuario,
      id_rol: usuarioRol.id_rol,
    };
    const pgError = Object.assign(
      new QueryFailedError(
        'INSERT INTO usuario_rol',
        [],
        new Error('duplicate key'),
      ),
      { driverError: { code: '23505' } },
    );
    repo.create.mockReturnValue(usuarioRol);
    repo.save.mockRejectedValue(pgError);

    // Act & Assert
    await expect(service.create(dto)).rejects.toThrow(ConflictException);
  });

  it('C03: lanza BadRequestException si el usuario o el rol no existen (codigo 23503)', async () => {
    // Arrange
    const usuarioRol = ejemplo();
    const dto: CreateUsuarioRolDto = {
      id_usuario: usuarioRol.id_usuario,
      id_rol: usuarioRol.id_rol,
    };
    const pgError = Object.assign(
      new QueryFailedError(
        'INSERT INTO usuario_rol',
        [],
        new Error('foreign key'),
      ),
      { driverError: { code: '23503' } },
    );
    repo.create.mockReturnValue(usuarioRol);
    repo.save.mockRejectedValue(pgError);

    // Act & Assert
    await expect(service.create(dto)).rejects.toThrow(BadRequestException);
  });

  it('C04: relanza error generico de base de datos al crear', async () => {
    // Arrange
    const usuarioRol = ejemplo();
    const dto: CreateUsuarioRolDto = {
      id_usuario: usuarioRol.id_usuario,
      id_rol: usuarioRol.id_rol,
    };
    repo.create.mockReturnValue(usuarioRol);
    repo.save.mockRejectedValue(new Error('Fallo de conexion'));

    // Act & Assert
    await expect(service.create(dto)).rejects.toThrow('Fallo de conexion');
  });

  it('C05: retorna el listado de asignaciones ordenadas por fecha descendente', async () => {
    // Arrange
    const lista = [ejemplo()];
    repo.find.mockResolvedValue(lista);

    // Act
    const result = await service.findAll();

    // Assert
    expect(repo.find).toHaveBeenCalledWith({
      order: { fecha_asignacion: 'DESC' },
    });
    expect(result).toEqual(lista);
  });

  it('C06: retorna un arreglo vacio cuando no existen asignaciones', async () => {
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
    expect(repo.findOneBy).toHaveBeenCalledWith({
      id_usuario_rol: idInexistente,
    });
  });

  it('C08: retorna una asignacion cuando el UUID existe', async () => {
    // Arrange
    const usuarioRol = ejemplo();
    repo.findOneBy.mockResolvedValue(usuarioRol);

    // Act
    const result = await service.findOne(usuarioRol.id_usuario_rol);

    // Assert
    expect(repo.findOneBy).toHaveBeenCalledWith({
      id_usuario_rol: usuarioRol.id_usuario_rol,
    });
    expect(result).toEqual(usuarioRol);
  });

  it('C09: actualiza los datos de una asignacion existente', async () => {
    // Arrange
    const usuarioRol = ejemplo();
    const dto: UpdateUsuarioRolDto = { estado: false };
    const usuarioRolActualizado: UsuarioRol = { ...usuarioRol, ...dto };
    repo.findOneBy.mockResolvedValue(usuarioRol);
    repo.save.mockResolvedValue(usuarioRolActualizado);

    // Act
    const result = await service.update(usuarioRol.id_usuario_rol, dto);

    // Assert
    expect(repo.findOneBy).toHaveBeenCalledWith({
      id_usuario_rol: usuarioRol.id_usuario_rol,
    });
    expect(repo.save).toHaveBeenCalledWith(usuarioRolActualizado);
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

  it('C11: lanza ConflictException si falla la actualizacion por asignacion duplicada', async () => {
    // Arrange
    const usuarioRol = ejemplo();
    const pgError = Object.assign(
      new QueryFailedError(
        'UPDATE usuario_rol',
        [],
        new Error('duplicate key'),
      ),
      { driverError: { code: '23505' } },
    );
    repo.findOneBy.mockResolvedValue(usuarioRol);
    repo.save.mockRejectedValue(pgError);

    // Act & Assert
    await expect(
      service.update(usuarioRol.id_usuario_rol, { estado: false }),
    ).rejects.toThrow(ConflictException);
    expect(repo.findOneBy).toHaveBeenCalledWith({
      id_usuario_rol: usuarioRol.id_usuario_rol,
    });
    expect(repo.save).toHaveBeenCalledWith({ ...usuarioRol, estado: false });
  });

  it('C12: elimina una asignacion existente correctamente', async () => {
    // Arrange
    const usuarioRol = ejemplo();
    repo.findOneBy.mockResolvedValue(usuarioRol);
    repo.remove.mockResolvedValue(usuarioRol);

    // Act
    const result = await service.remove(usuarioRol.id_usuario_rol);

    // Assert
    expect(repo.findOneBy).toHaveBeenCalledWith({
      id_usuario_rol: usuarioRol.id_usuario_rol,
    });
    expect(repo.remove).toHaveBeenCalledWith(usuarioRol);
    expect(result).toBeUndefined();
  });
});
