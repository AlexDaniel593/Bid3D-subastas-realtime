import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Persona } from '../../persona/entities/persona.entity';

@Entity({ name: 'usuario' })
export class Usuario {
  @ApiProperty({
    description: 'UUID del usuario',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  @PrimaryGeneratedColumn('uuid', { name: 'id_usuario' })
  id_usuario: string;

  @ApiProperty({
    description: 'UUID de la persona asociada',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @Column({ type: 'uuid', name: 'id_persona', unique: true })
  id_persona: string;

  @ApiProperty({ description: 'Nombre de usuario único', example: 'dguaman' })
  @Column({ type: 'varchar', length: 50, unique: true })
  username: string;

  @ApiProperty({ description: 'Hash de la contraseña', example: '$2b$10$hashDeEjemplo' })
  @Column({ type: 'varchar', length: 255 })
  password_hash: string;

  @ApiProperty({ description: 'Estado del usuario', example: true })
  @Column({ type: 'boolean', default: true })
  estado: boolean;

  @ApiProperty({
    description: 'Fecha de creación',
    example: '2026-01-01T00:00:00.000Z',
  })
  @CreateDateColumn({
    type: 'timestamp',
    name: 'fecha_creacion',
    default: () => 'CURRENT_TIMESTAMP',
  })
  fecha_creacion: Date;

  @ApiProperty({ description: 'Indica si el correo fue verificado', example: false })
  @Column({ type: 'boolean', name: 'correo_verificado', default: false })
  correo_verificado: boolean;

  @ApiPropertyOptional({ description: 'Persona asociada', type: () => Persona })
  @OneToOne(() => Persona)
  @JoinColumn({ name: 'id_persona' })
  persona?: Persona;
}
