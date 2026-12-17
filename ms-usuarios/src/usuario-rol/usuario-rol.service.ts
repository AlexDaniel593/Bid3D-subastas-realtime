import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { CreateUsuarioRolDto } from './dto/create-usuario-rol.dto';
import { UpdateUsuarioRolDto } from './dto/update-usuario-rol.dto';
import { UsuarioRol } from './entities/usuario-rol.entity';

@Injectable()
export class UsuarioRolService {
  constructor(
    @InjectRepository(UsuarioRol)
    private readonly usuariosRoles: Repository<UsuarioRol>,
  ) {}

  async create(dto: CreateUsuarioRolDto): Promise<UsuarioRol> {
    try {
      return await this.usuariosRoles.save(this.usuariosRoles.create(dto));
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  findAll(): Promise<UsuarioRol[]> {
    return this.usuariosRoles.find({ order: { fecha_asignacion: 'DESC' } });
  }

  async findOne(id: string): Promise<UsuarioRol> {
    const usuarioRol = await this.usuariosRoles.findOneBy({
      id_usuario_rol: id,
    });
    if (!usuarioRol) {
      throw new NotFoundException(`No existe la asignación de rol ${id}`);
    }
    return usuarioRol;
  }

  async update(id: string, dto: UpdateUsuarioRolDto): Promise<UsuarioRol> {
    const usuarioRol = await this.findOne(id);
    Object.assign(usuarioRol, dto);
    try {
      return await this.usuariosRoles.save(usuarioRol);
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  async remove(id: string): Promise<void> {
    const usuarioRol = await this.findOne(id);
    await this.usuariosRoles.remove(usuarioRol);
  }

  private handleDatabaseError(error: unknown): never {
    if (error instanceof QueryFailedError) {
      const code = (error.driverError as { code?: string }).code;
      if (code === '23505') {
        throw new ConflictException('El rol ya está asignado al usuario');
      }
      if (code === '23503') {
        throw new BadRequestException('El usuario o el rol indicado no existe');
      }
    }
    throw error;
  }
}
