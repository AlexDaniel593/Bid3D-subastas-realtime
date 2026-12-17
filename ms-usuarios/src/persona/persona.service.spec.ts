import { Test, TestingModule } from '@nestjs/testing';
import { PersonaService } from './persona.service';
import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import { Persona } from './entities/persona.entity';
import { CreatePersonaDto } from './dto/create-persona.dto';
import { UpdatePersonaDto } from './dto/update-persona.dto';

describe('PersonaService', () => {
  let service: PersonaService;

  let repo: {
    create: jest.Mock<(dto: CreatePersonaDto) => Persona>;
    save: jest.Mock<(persona: Persona) => Promise<Persona>>;
    find: jest.Mock<(options?: unknown) => Promise<Persona[]>>;
    findOneBy: jest.Mock<
      (where: { id_persona: string }) => Promise<Persona | null>
    >;
    remove: jest.Mock<(persona: Persona) => Promise<Persona>>;
  };

  const ejemplo = (): Persona => ({
    id_persona: '550e8400-e29b-41d4-a716-446655440000',
    nombres: 'Danie',
    apellidos: 'Guaman',
    identificacion: '1752756369',
    correo: 'daniel.ejemplo@ejemplo.com',
    telefono: '0978604708',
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
        PersonaService,
        {
          provide: getRepositoryToken(Persona),
          useValue: repo,
        },
      ],
    }).compile();

    service = module.get<PersonaService>(PersonaService);
  });

  it('C01: crea y guarda una persona', async () => {
    // Arrange
    const persona = ejemplo();
    const dto: CreatePersonaDto = {
      nombres: persona.nombres,
      apellidos: persona.apellidos,
      identificacion: persona.identificacion,
      correo: persona.correo,
      telefono: persona.telefono ?? undefined,
    };
    repo.create.mockReturnValue(persona);
    repo.save.mockResolvedValue(persona);

    // Act
    const result = await service.create(dto);

    // Assert
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(persona);
    expect(result).toEqual(persona);
  });

  it('C02: lanza ConflictException si la identificacion ya existe (codigo 23505)', async () => {
    // Arrange
    const persona = ejemplo();
    const dto: CreatePersonaDto = {
      nombres: persona.nombres,
      apellidos: persona.apellidos,
      identificacion: persona.identificacion,
      correo: persona.correo,
    };
    const pgError = Object.assign(
      new QueryFailedError(
        'INSERT INTO persona',
        [],
        new Error('duplicate key'),
      ),
      { driverError: { code: '23505' } },
    );
    repo.create.mockReturnValue(persona);
    repo.save.mockRejectedValue(pgError);

    // Act & Assert
    await expect(service.create(dto)).rejects.toThrow(ConflictException);
  });

  it('C03: relanza error generico de base de datos al crear', async () => {
    // Arrange
    const persona = ejemplo();
    const dto: CreatePersonaDto = {
      nombres: persona.nombres,
      apellidos: persona.apellidos,
      identificacion: persona.identificacion,
      correo: persona.correo,
    };
    repo.create.mockReturnValue(persona);
    repo.save.mockRejectedValue(new Error('Fallo de conexion'));

    // Act & Assert
    await expect(service.create(dto)).rejects.toThrow('Fallo de conexion');
  });

  it('C04: retorna el listado de personas ordenadas por apellidos y nombres', async () => {
    // Arrange
    const lista = [ejemplo()];
    repo.find.mockResolvedValue(lista);

    // Act
    const result = await service.findAll();

    // Assert
    expect(repo.find).toHaveBeenCalledWith({
      order: { apellidos: 'ASC', nombres: 'ASC' },
    });
    expect(result).toEqual(lista);
  });

  it('C05: retorna un arreglo vacio cuando no existen personas', async () => {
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
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: idInexistente });
  });

  it('C07: retorna una persona cuando el UUID existe', async () => {
    // Arrange
    const persona = ejemplo();
    repo.findOneBy.mockResolvedValue(persona);

    // Act
    const result = await service.findOne(persona.id_persona);

    // Assert
    expect(repo.findOneBy).toHaveBeenCalledWith({
      id_persona: persona.id_persona,
    });
    expect(result).toEqual(persona);
  });

  it('C08: actualiza los datos de una persona existente', async () => {
    // Arrange
    const persona = ejemplo();
    const dto: UpdatePersonaDto = { telefono: '0999999999' };
    const personaActualizada: Persona = { ...persona, ...dto };
    repo.findOneBy.mockResolvedValue(persona);
    repo.save.mockResolvedValue(personaActualizada);

    // Act
    const result = await service.update(persona.id_persona, dto);

    // Assert
    expect(repo.findOneBy).toHaveBeenCalledWith({
      id_persona: persona.id_persona,
    });
    expect(repo.save).toHaveBeenCalledWith(personaActualizada);
    expect(result.telefono).toBe('0999999999');
  });

  it('C09: lanza NotFoundException al intentar actualizar un UUID inexistente', async () => {
    // Arrange
    const idInexistente = '550e8400-e29b-41d4-a716-446655449999';
    repo.findOneBy.mockResolvedValue(null);

    // Act & Assert
    await expect(
      service.update(idInexistente, { telefono: '0999999999' }),
    ).rejects.toThrow(NotFoundException);
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('C10: elimina una persona existente correctamente', async () => {
    // Arrange
    const persona = ejemplo();
    repo.findOneBy.mockResolvedValue(persona);
    repo.remove.mockResolvedValue(persona);

    // Act
    const result = await service.remove(persona.id_persona);

    // Assert
    expect(repo.findOneBy).toHaveBeenCalledWith({
      id_persona: persona.id_persona,
    });
    expect(repo.remove).toHaveBeenCalledWith(persona);
    expect(result).toBeUndefined();
  });

  it('C11: lanza ConflictException si falla la actualizacion por identificacion duplicada', async () => {
    // Arrange
    const persona = ejemplo();
    const pgError = Object.assign(
      new QueryFailedError('UPDATE persona', [], new Error('duplicate key')),
      { driverError: { code: '23505' } },
    );
    repo.findOneBy.mockResolvedValue(persona);
    repo.save.mockRejectedValue(pgError);

    // Act & Assert
    await expect(
      service.update(persona.id_persona, { telefono: '0999999999' }),
    ).rejects.toThrow(ConflictException);
    expect(repo.findOneBy).toHaveBeenCalledWith({
      id_persona: persona.id_persona,
    });
    expect(repo.save).toHaveBeenCalledWith({
      ...persona,
      telefono: '0999999999',
    });
  });
});
