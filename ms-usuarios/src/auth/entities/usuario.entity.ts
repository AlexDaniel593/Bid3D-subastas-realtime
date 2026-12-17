// Este repositorio ya tiene la entidad Usuario del CRUD (src/usuario). Se reexporta
// para que AuthModule use la misma clase y TypeORM no registre dos sobre la tabla usuario.
export { Usuario } from '../../usuario/entities/usuario.entity';
