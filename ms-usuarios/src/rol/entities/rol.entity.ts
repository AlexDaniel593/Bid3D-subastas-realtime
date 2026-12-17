import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'rol' })
export class Rol {
  @ApiProperty({
    description: 'UUID del rol',
    example: '550e8400-e29b-41d4-a716-446655440002',
  })
  @PrimaryGeneratedColumn('uuid', { name: 'id_rol' })
  id_rol: string;

  @ApiProperty({ description: 'Nombre único del rol', example: 'ADMINISTRADOR' })
  @Column({ type: 'varchar', length: 50, unique: true })
  nombre: string;

  @ApiPropertyOptional({
    description: 'Descripción del rol',
    example: 'Rol con acceso total al sistema',
    nullable: true,
  })
  @Column({ type: 'varchar', length: 255, nullable: true })
  descripcion: string | null;

  @ApiProperty({ description: 'Estado del rol', example: true })
  @Column({ type: 'boolean', default: true })
  estado: boolean;
}
