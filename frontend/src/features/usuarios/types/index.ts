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
}
