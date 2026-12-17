import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class RegistroDto {
  @ApiProperty({ description: 'Nombres de la persona', example: 'Daniel', maxLength: 100 })
  @IsString() @IsNotEmpty() @MaxLength(100) nombres!: string;

  @ApiProperty({ description: 'Apellidos de la persona', example: 'Guaman', maxLength: 100 })
  @IsString() @IsNotEmpty() @MaxLength(100) apellidos!: string;

  @ApiProperty({ description: 'Número de identificación único', example: '1752756369', maxLength: 20 })
  @IsString() @IsNotEmpty() @MaxLength(20) identificacion!: string;

  @ApiProperty({ description: 'Correo electrónico de contacto', example: 'daniel@ejemplo.com', maxLength: 150 })
  @IsEmail() @MaxLength(150) correo!: string;

  @ApiPropertyOptional({ description: 'Teléfono de contacto', example: '0991234567', maxLength: 20 })
  @IsOptional() @IsString() @MaxLength(20) telefono?: string;

  @ApiProperty({ description: 'Nombre de usuario único', example: 'dguaman', minLength: 4, maxLength: 30 })
  @Matches(/^[a-zA-Z0-9._-]{4,30}$/) username!: string;

  @ApiProperty({ description: 'Contraseña de la cuenta', example: 'PasswordSeguro123', minLength: 10, maxLength: 72 })
  @IsString() @MinLength(10) @MaxLength(72) password!: string;
}
