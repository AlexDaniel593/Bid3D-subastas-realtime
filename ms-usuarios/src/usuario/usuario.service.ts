import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { Usuario } from './entities/usuario.entity';

@Injectable()
export class UsuarioService {
  constructor(
    @InjectRepository(Usuario)
    private readonly usuarios: Repository<Usuario>,
  ) {}

  async create(dto: CreateUsuarioDto): Promise<Usuario> {
    try {
      return await this.usuarios.save(this.usuarios.create(dto));
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  findAll(): Promise<Usuario[]> {
    return this.usuarios.find({ order: { username: 'ASC' } });
  }

  async findOne(id: string): Promise<Usuario> {
    const usuario = await this.usuarios.findOneBy({ id_usuario: id });
    if (!usuario) throw new NotFoundException(`No existe el usuario ${id}`);
    return usuario;
  }

  async update(id: string, dto: UpdateUsuarioDto): Promise<Usuario> {
    const usuario = await this.findOne(id);
    Object.assign(usuario, dto);
    try {
      return await this.usuarios.save(usuario);
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  async remove(id: string): Promise<void> {
    const usuario = await this.findOne(id);
    await this.usuarios.remove(usuario);
  }

  private handleDatabaseError(error: unknown): never {
    if (error instanceof QueryFailedError) {
      const code = (error.driverError as { code?: string }).code;
      if (code === '23505') {
        throw new ConflictException(
          'El username ya está registrado o la persona ya tiene un usuario',
        );
      }
      if (code === '23503') {
        throw new BadRequestException('La persona indicada no existe');
      }
    }
    throw error;
  }
}
