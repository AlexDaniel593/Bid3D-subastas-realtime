import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'persona' })
export class Persona {
  @ApiProperty({
    description: 'UUID de la persona',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @PrimaryGeneratedColumn('uuid', { name: 'id_persona' })
  id_persona: string;

  @ApiProperty({ description: 'Nombres de la persona', example: 'Daniel' })
  @Column({ type: 'varchar', length: 100 })
  nombres: string;

  @ApiProperty({ description: 'Apellidos de la persona', example: 'Guaman' })
  @Column({ type: 'varchar', length: 100 })
  apellidos: string;

  @ApiProperty({ description: 'Identificación única', example: '1752756369' })
  @Column({ type: 'varchar', length: 20, unique: true })
  identificacion: string;

  @ApiProperty({ description: 'Correo electrónico', example: 'daniel@ejemplo.com' })
  @Column({ type: 'varchar', length: 150 })
  correo: string;

  @ApiPropertyOptional({ description: 'Teléfono de contacto', example: '0991234567', nullable: true })
  @Column({ type: 'varchar', length: 20, nullable: true })
  telefono: string | null;

  @ApiProperty({ description: 'Estado de la persona', example: true })
  @Column({ type: 'boolean', default: true })
  estado: boolean;
}
