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
  @PrimaryGeneratedColumn('uuid', { name: 'id_usuario' })
  id_usuario: string;

  @Column({ type: 'uuid', name: 'id_persona', unique: true })
  id_persona: string;

  @Column({ type: 'varchar', length: 50, unique: true })
  username: string;

  @Column({ type: 'varchar', length: 255 })
  password_hash: string;

  @Column({ type: 'boolean', default: true })
  estado: boolean;

  @CreateDateColumn({
    type: 'timestamp',
    name: 'fecha_creacion',
    default: () => 'CURRENT_TIMESTAMP',
  })
  fecha_creacion: Date;

  // Columna añadida por database/02_auth.sql (Laboratorio 04).
  @Column({ type: 'boolean', name: 'correo_verificado', default: false })
  correo_verificado: boolean;

  @OneToOne(() => Persona)
  @JoinColumn({ name: 'id_persona' })
  persona?: Persona;
}
