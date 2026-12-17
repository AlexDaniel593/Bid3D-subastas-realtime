import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { UsuarioRolService } from './usuario-rol.service';
import { CreateUsuarioRolDto } from './dto/create-usuario-rol.dto';
import { UpdateUsuarioRolDto } from './dto/update-usuario-rol.dto';
import { UsuarioRol } from './entities/usuario-rol.entity';

@ApiTags('Usuario-Rol')
@Controller('usuario-rol')
export class UsuarioRolController {
  constructor(private readonly usuarioRolService: UsuarioRolService) {}

  @Post()
  @ApiOperation({ summary: 'Asignar un rol a un usuario' })
  @ApiCreatedResponse({ description: 'Rol asignado', type: UsuarioRol })
  @ApiBadRequestResponse({ description: 'Datos inválidos o usuario/rol inexistente' })
  @ApiConflictResponse({ description: 'El rol ya está asignado al usuario' })
  create(@Body() createUsuarioRolDto: CreateUsuarioRolDto) {
    return this.usuarioRolService.create(createUsuarioRolDto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar asignaciones usuario-rol' })
  @ApiOkResponse({ description: 'Listado de asignaciones', type: [UsuarioRol] })
  findAll() {
    return this.usuarioRolService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener una asignación por ID' })
  @ApiParam({ name: 'id', description: 'UUID de la asignación usuario-rol' })
  @ApiOkResponse({ description: 'Asignación encontrada', type: UsuarioRol })
  @ApiNotFoundResponse({ description: 'Asignación no encontrada' })
  findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.usuarioRolService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar una asignación usuario-rol' })
  @ApiParam({ name: 'id', description: 'UUID de la asignación usuario-rol' })
  @ApiOkResponse({ description: 'Asignación actualizada', type: UsuarioRol })
  @ApiNotFoundResponse({ description: 'Asignación no encontrada' })
  @ApiConflictResponse({ description: 'Asignación duplicada' })
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() updateUsuarioRolDto: UpdateUsuarioRolDto,
  ) {
    return this.usuarioRolService.update(id, updateUsuarioRolDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar una asignación usuario-rol' })
  @ApiParam({ name: 'id', description: 'UUID de la asignación usuario-rol' })
  @ApiOkResponse({ description: 'Asignación eliminada' })
  @ApiNotFoundResponse({ description: 'Asignación no encontrada' })
  remove(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.usuarioRolService.remove(id);
  }
}
