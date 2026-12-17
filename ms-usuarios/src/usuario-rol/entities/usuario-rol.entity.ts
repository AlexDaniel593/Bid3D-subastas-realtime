import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Rol } from '../../rol/entities/rol.entity';
import { Usuario } from '../../usuario/entities/usuario.entity';

@Entity({ name: 'usuario_rol' })
@Unique('uq_usuario_rol', ['id_usuario', 'id_rol'])
export class UsuarioRol {
  @ApiProperty({
    description: 'UUID de la asignación usuario-rol',
    example: '550e8400-e29b-41d4-a716-446655440003',
  })
  @PrimaryGeneratedColumn('uuid', { name: 'id_usuario_rol' })
  id_usuario_rol: string;

  @ApiProperty({
    description: 'UUID del usuario',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  @Column({ type: 'uuid', name: 'id_usuario' })
  id_usuario: string;

  @ApiProperty({
    description: 'UUID del rol',
    example: '550e8400-e29b-41d4-a716-446655440002',
  })
  @Column({ type: 'uuid', name: 'id_rol' })
  id_rol: string;

  @ApiProperty({
    description: 'Fecha de asignación',
    example: '2026-01-01T00:00:00.000Z',
  })
  @CreateDateColumn({
    type: 'timestamp',
    name: 'fecha_asignacion',
    default: () => 'CURRENT_TIMESTAMP',
  })
  fecha_asignacion: Date;

  @ApiProperty({ description: 'Estado de la asignación', example: true })
  @Column({ type: 'boolean', default: true })
  estado: boolean;

  @ApiPropertyOptional({ description: 'Usuario asociado', type: () => Usuario })
  @ManyToOne(() => Usuario)
  @JoinColumn({ name: 'id_usuario' })
  usuario?: Usuario;

  @ApiPropertyOptional({ description: 'Rol asociado', type: () => Rol })
  @ManyToOne(() => Rol)
  @JoinColumn({ name: 'id_rol' })
  rol?: Rol;
}
