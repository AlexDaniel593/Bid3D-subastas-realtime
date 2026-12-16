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
  @PrimaryGeneratedColumn('uuid', { name: 'id_usuario_rol' })
  id_usuario_rol: string;

  @Column({ type: 'uuid', name: 'id_usuario' })
  id_usuario: string;

  @Column({ type: 'uuid', name: 'id_rol' })
  id_rol: string;

  @CreateDateColumn({
    type: 'timestamp',
    name: 'fecha_asignacion',
    default: () => 'CURRENT_TIMESTAMP',
  })
  fecha_asignacion: Date;

  @Column({ type: 'boolean', default: true })
  estado: boolean;

  @ManyToOne(() => Usuario)
  @JoinColumn({ name: 'id_usuario' })
  usuario?: Usuario;

  @ManyToOne(() => Rol)
  @JoinColumn({ name: 'id_rol' })
  rol?: Rol;
}
