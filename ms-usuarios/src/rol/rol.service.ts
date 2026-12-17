import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { CreateRolDto } from './dto/create-rol.dto';
import { UpdateRolDto } from './dto/update-rol.dto';
import { Rol } from './entities/rol.entity';

@Injectable()
export class RolService {
  constructor(
    @InjectRepository(Rol)
    private readonly roles: Repository<Rol>,
  ) {}

  async create(dto: CreateRolDto): Promise<Rol> {
    try {
      return await this.roles.save(this.roles.create(dto));
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  findAll(): Promise<Rol[]> {
    return this.roles.find({ order: { nombre: 'ASC' } });
  }

  async findOne(id: string): Promise<Rol> {
    const rol = await this.roles.findOneBy({ id_rol: id });
    if (!rol) throw new NotFoundException(`No existe el rol ${id}`);
    return rol;
  }

  async update(id: string, dto: UpdateRolDto): Promise<Rol> {
    const rol = await this.findOne(id);
    Object.assign(rol, dto);
    try {
      return await this.roles.save(rol);
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  async remove(id: string): Promise<void> {
    const rol = await this.findOne(id);
    await this.roles.remove(rol);
  }

  private handleDatabaseError(error: unknown): never {
    if (
      error instanceof QueryFailedError &&
      (error.driverError as { code?: string }).code === '23505'
    ) {
      throw new ConflictException('El nombre del rol ya está registrado');
    }
    throw error;
  }
}
