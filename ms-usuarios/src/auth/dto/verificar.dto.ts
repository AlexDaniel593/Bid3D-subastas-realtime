import { ApiProperty } from '@nestjs/swagger';
import { Matches } from 'class-validator';

export class VerificarDto {
  @ApiProperty({
    description: 'Nombre de usuario a verificar',
    example: 'dguaman',
    minLength: 4,
    maxLength: 30,
  })
  @Matches(/^[a-zA-Z0-9._-]{4,30}$/)
  username!: string;

  @ApiProperty({
    description: 'Código OTP de 6 dígitos enviado al correo',
    example: '123456',
    pattern: '^\\d{6}$',
  })
  @Matches(/^\d{6}$/)
  codigo!: string;
}
