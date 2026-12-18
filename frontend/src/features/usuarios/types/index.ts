export interface Usuario {
  id_usuario: string;
  username: string;
  nombres: string;
  apellidos: string;
  correo_verificado: boolean;
  roles: string[];
}
export interface Rol {
  id_rol: string;
  nombre: string;
  descripcion: string | null;
  estado: boolean;
}

export interface RolInput {
  nombre: string;
  descripcion: string;
  estado: boolean;
}
