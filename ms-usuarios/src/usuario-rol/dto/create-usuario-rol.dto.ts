import { IsBoolean, IsOptional, IsUUID } from 'class-validator';

export class CreateUsuarioRolDto {
  @IsUUID()
  id_usuario: string;

  @IsUUID()
  id_rol: string;

  @IsOptional()
  @IsBoolean()
  estado?: boolean;
}
