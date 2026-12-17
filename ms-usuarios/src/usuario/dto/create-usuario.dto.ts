import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateUsuarioDto {
  @ApiProperty({
    description: 'UUID de la persona asociada',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  @IsUUID()
  id_persona: string;

  @ApiProperty({ description: 'Nombre de usuario único', example: 'dguaman', maxLength: 50 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  username: string;

  @ApiProperty({
    description: 'Hash de la contraseña',
    example: '$2b$10$hashDeEjemplo',
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  password_hash: string;

  @ApiPropertyOptional({ description: 'Estado del usuario', example: true, default: true })
  @IsOptional()
  @IsBoolean()
  estado?: boolean;
}
