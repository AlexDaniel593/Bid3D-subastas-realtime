import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateUsuarioDto {
  @IsUUID()
  id_persona: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  username: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  password_hash: string;

  @IsOptional()
  @IsBoolean()
  estado?: boolean;
}
