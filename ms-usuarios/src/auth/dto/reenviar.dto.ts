import { ApiProperty } from '@nestjs/swagger';
import { Matches } from 'class-validator';

export class ReenviarDto {
  @ApiProperty({
    description: 'Nombre de usuario de la cuenta pendiente',
    example: 'dguaman',
    minLength: 4,
    maxLength: 30,
  })
  @Matches(/^[a-zA-Z0-9._-]{4,30}$/)
  username!: string;
}
