import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsISO8601, IsOptional, IsUUID, Matches } from 'class-validator';

export class CrearSubastaDto {
  @ApiProperty() @IsUUID() id_bien: string;
  @ApiProperty({ example: '100.00' }) @Matches(/^\d{1,10}(\.\d{1,2})?$/) precio_base: string;
  @ApiProperty({ example: '1.00' }) @Matches(/^\d{1,10}(\.\d{1,2})?$/) incremento_minimo: string;
  @ApiProperty({ example: '2027-01-01T15:00:00Z' })
  @IsISO8601({ strict: true })
  @Matches(/(Z|[+-]\d{2}:\d{2})$/)
  fecha_inicio: string;
  @ApiProperty({ example: '2027-01-01T16:00:00Z' })
  @IsISO8601({ strict: true })
  @Matches(/(Z|[+-]\d{2}:\d{2})$/)
  fecha_fin_programada: string;
}
export class RecargaDto {
  @ApiProperty({
    example: '500.00',
    description: 'Importe decimal como texto, sin errores de punto flotante',
  })
  @Matches(/^\d{1,10}(\.\d{1,2})?$/)
  monto: string;
  @ApiProperty({ description: 'UUID único para reintentar sin duplicar la recarga' })
  @IsUUID()
  id_solicitud: string;
}
export class OfertaDto extends RecargaDto {}
export class PujaWsDto extends OfertaDto {
  @ApiProperty() @IsUUID() id_subasta: string;
}
export class SalaDto {
  @IsUUID() id_subasta: string;
}
export class FiltrosDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() id_subasta?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() id_usuario?: string;
  @ApiPropertyOptional() @IsOptional() @IsISO8601({ strict: true }) desde?: string;
  @ApiPropertyOptional() @IsOptional() @IsISO8601({ strict: true }) hasta?: string;
  @ApiPropertyOptional() @IsOptional() @Matches(/^\d{1,8}$/) offset?: string;
}
