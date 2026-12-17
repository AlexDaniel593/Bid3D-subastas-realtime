import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    description: 'Nombre de usuario',
    example: 'dguaman',
    minLength: 4,
    maxLength: 30,
  })
  @Matches(/^[a-zA-Z0-9._-]{4,30}$/)
  username!: string;

  @ApiProperty({
    description: 'Contraseña de la cuenta',
    example: 'PasswordSeguro123',
    minLength: 10,
    maxLength: 72,
  })
  @IsString()
  password!: string;
}
