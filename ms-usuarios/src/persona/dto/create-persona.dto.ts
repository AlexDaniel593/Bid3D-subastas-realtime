import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreatePersonaDto {
  @ApiProperty({ description: 'Nombres de la persona', example: 'Daniel', maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  nombres: string;

  @ApiProperty({ description: 'Apellidos de la persona', example: 'Guaman', maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  apellidos: string;

  @ApiProperty({ description: 'Identificación única de la persona', example: '1752756369', maxLength: 20 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  identificacion: string;

  @ApiProperty({ description: 'Correo electrónico', example: 'daniel@ejemplo.com', maxLength: 150 })
  @IsEmail()
  @MaxLength(150)
  correo: string;

  @ApiPropertyOptional({ description: 'Teléfono de contacto', example: '0991234567', maxLength: 20 })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  telefono?: string;
}
