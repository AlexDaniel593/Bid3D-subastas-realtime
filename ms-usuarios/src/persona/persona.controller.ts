import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { PersonaService } from './persona.service';
import { CreatePersonaDto } from './dto/create-persona.dto';
import { UpdatePersonaDto } from './dto/update-persona.dto';
import { Persona } from './entities/persona.entity';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@ApiTags('Personas')
@ApiBearerAuth('bearer')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles('ADMINISTRADOR')
@Controller('persona')
export class PersonaController {
  constructor(private readonly personaService: PersonaService) {}

  @Post()
  @ApiOperation({ summary: 'Crear una persona' })
  @ApiCreatedResponse({ description: 'Persona creada', type: Persona })
  @ApiBadRequestResponse({ description: 'Datos de entrada inválidos' })
  @ApiConflictResponse({ description: 'La identificación ya está registrada' })
  create(@Body() createPersonaDto: CreatePersonaDto) {
    return this.personaService.create(createPersonaDto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar personas' })
  @ApiOkResponse({ description: 'Listado de personas', type: [Persona] })
  findAll() {
    return this.personaService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener una persona por ID' })
  @ApiParam({ name: 'id', description: 'UUID de la persona' })
  @ApiOkResponse({ description: 'Persona encontrada', type: Persona })
  @ApiNotFoundResponse({ description: 'Persona no encontrada' })
  findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.personaService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar una persona' })
  @ApiParam({ name: 'id', description: 'UUID de la persona' })
  @ApiOkResponse({ description: 'Persona actualizada', type: Persona })
  @ApiNotFoundResponse({ description: 'Persona no encontrada' })
  @ApiConflictResponse({ description: 'La identificación ya está registrada' })
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() updatePersonaDto: UpdatePersonaDto,
  ) {
    return this.personaService.update(id, updatePersonaDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar una persona' })
  @ApiParam({ name: 'id', description: 'UUID de la persona' })
  @ApiOkResponse({ description: 'Persona eliminada' })
  @ApiNotFoundResponse({ description: 'Persona no encontrada' })
  remove(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.personaService.remove(id);
  }
}
