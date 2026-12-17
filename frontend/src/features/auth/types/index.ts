export interface Profile {
  id_usuario: string;
  username: string;
  roles: string[];
}
export interface LoginResponse {
  access_token: string;
  token_type: string;
  expires_in: string;
}
export interface Message {
  mensaje: string;
}
