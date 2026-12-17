import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsUUID } from 'class-validator';

export class CreateUsuarioRolDto {
  @ApiProperty({
    description: 'UUID del usuario',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  @IsUUID()
  id_usuario: string;

  @ApiProperty({
    description: 'UUID del rol a asignar',
    example: '550e8400-e29b-41d4-a716-446655440002',
  })
  @IsUUID()
  id_rol: string;

  @ApiPropertyOptional({ description: 'Estado de la asignación', example: true, default: true })
  @IsOptional()
  @IsBoolean()
  estado?: boolean;
}
