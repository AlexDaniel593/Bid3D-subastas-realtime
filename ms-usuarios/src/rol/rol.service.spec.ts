import { Test, TestingModule } from '@nestjs/testing';
import { RolService } from './rol.service';
import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import { Rol } from './entities/rol.entity';
import { CreateRolDto } from './dto/create-rol.dto';
import { UpdateRolDto } from './dto/update-rol.dto';

describe('RolService', () => {
  let service: RolService;

  let repo: {
    create: jest.Mock<(dto: CreateRolDto) => Rol>;
    save: jest.Mock<(rol: Rol) => Promise<Rol>>;
    find: jest.Mock<(options?: unknown) => Promise<Rol[]>>;
    findOneBy: jest.Mock<(where: { id_rol: string }) => Promise<Rol | null>>;
    remove: jest.Mock<(rol: Rol) => Promise<Rol>>;
  };

  const ejemplo = (): Rol => ({
    id_rol: '550e8400-e29b-41d4-a716-446655440000',
    nombre: 'ADMINISTRADOR',
    descripcion: 'Rol con acceso total al sistema',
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
        RolService,
        {
          provide: getRepositoryToken(Rol),
          useValue: repo,
        },
      ],
    }).compile();

    service = module.get<RolService>(RolService);
  });

  it('C01: crea y guarda un rol', async () => {
    // Arrange
    const rol = ejemplo();
    const dto: CreateRolDto = {
      nombre: rol.nombre,
      descripcion: rol.descripcion ?? undefined,
      estado: rol.estado,
    };
    repo.create.mockReturnValue(rol);
    repo.save.mockResolvedValue(rol);

    // Act
    const result = await service.create(dto);

    // Assert
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(rol);
    expect(result).toEqual(rol);
  });

  it('C02: lanza ConflictException si el nombre del rol ya existe (codigo 23505)', async () => {
    // Arrange
    const rol = ejemplo();
    const dto: CreateRolDto = { nombre: rol.nombre };
    const pgError = Object.assign(
      new QueryFailedError('INSERT INTO rol', [], new Error('duplicate key')),
      { driverError: { code: '23505' } },
    );
    repo.create.mockReturnValue(rol);
    repo.save.mockRejectedValue(pgError);

    // Act & Assert
    await expect(service.create(dto)).rejects.toThrow(ConflictException);
  });

  it('C03: relanza error generico de base de datos al crear', async () => {
    // Arrange
    const rol = ejemplo();
    const dto: CreateRolDto = { nombre: rol.nombre };
    repo.create.mockReturnValue(rol);
    repo.save.mockRejectedValue(new Error('Fallo de conexion'));

    // Act & Assert
    await expect(service.create(dto)).rejects.toThrow('Fallo de conexion');
  });

  it('C04: retorna el listado de roles ordenados por nombre', async () => {
    // Arrange
    const lista = [ejemplo()];
    repo.find.mockResolvedValue(lista);

    // Act
    const result = await service.findAll();

    // Assert
    expect(repo.find).toHaveBeenCalledWith({ order: { nombre: 'ASC' } });
    expect(result).toEqual(lista);
  });

  it('C05: retorna un arreglo vacio cuando no existen roles', async () => {
    // Arrange
    repo.find.mockResolvedValue([]);

    // Act
    const result = await service.findAll();

    // Assert
    expect(result).toEqual([]);
  });

  it('C06: rechaza un ID que no existe', async () => {
    // Arrange
    const idInexistente = '550e8400-e29b-41d4-a716-446655449999';
    repo.findOneBy.mockResolvedValue(null);

    // Act & Assert
    await expect(service.findOne(idInexistente)).rejects.toThrow(
      NotFoundException,
    );
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_rol: idInexistente });
  });

  it('C07: retorna un rol cuando el UUID existe', async () => {
    // Arrange
    const rol = ejemplo();
    repo.findOneBy.mockResolvedValue(rol);

    // Act
    const result = await service.findOne(rol.id_rol);

    // Assert
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_rol: rol.id_rol });
    expect(result).toEqual(rol);
  });

  it('C08: actualiza los datos de un rol existente', async () => {
    // Arrange
    const rol = ejemplo();
    const dto: UpdateRolDto = { descripcion: 'Rol actualizado' };
    const rolActualizado: Rol = { ...rol, ...dto };
    repo.findOneBy.mockResolvedValue(rol);
    repo.save.mockResolvedValue(rolActualizado);

    // Act
    const result = await service.update(rol.id_rol, dto);

    // Assert
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_rol: rol.id_rol });
    expect(repo.save).toHaveBeenCalledWith(rolActualizado);
    expect(result.descripcion).toBe('Rol actualizado');
  });

  it('C09: lanza NotFoundException al intentar actualizar un UUID inexistente', async () => {
    // Arrange
    const idInexistente = '550e8400-e29b-41d4-a716-446655449999';
    repo.findOneBy.mockResolvedValue(null);

    // Act & Assert
    await expect(
      service.update(idInexistente, { descripcion: 'Rol actualizado' }),
    ).rejects.toThrow(NotFoundException);
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('C10: lanza ConflictException si falla la actualizacion por nombre duplicado', async () => {
    // Arrange
    const rol = ejemplo();
    const pgError = Object.assign(
      new QueryFailedError('UPDATE rol', [], new Error('duplicate key')),
      { driverError: { code: '23505' } },
    );
    repo.findOneBy.mockResolvedValue(rol);
    repo.save.mockRejectedValue(pgError);

    // Act & Assert
    await expect(
      service.update(rol.id_rol, { nombre: 'USUARIO' }),
    ).rejects.toThrow(ConflictException);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_rol: rol.id_rol });
    expect(repo.save).toHaveBeenCalledWith({ ...rol, nombre: 'USUARIO' });
  });

  it('C11: elimina un rol existente correctamente', async () => {
    // Arrange
    const rol = ejemplo();
    repo.findOneBy.mockResolvedValue(rol);
    repo.remove.mockResolvedValue(rol);

    // Act
    const result = await service.remove(rol.id_rol);

    // Assert
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_rol: rol.id_rol });
    expect(repo.remove).toHaveBeenCalledWith(rol);
    expect(result).toBeUndefined();
  });
});
