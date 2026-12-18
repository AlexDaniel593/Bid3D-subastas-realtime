"use client";

import type { FormEvent } from "react";

import type { Rol } from "../../usuarios";

import { fields } from "../../../lib/forms";
import { usuariosService } from "../../usuarios";
import type { UsersProps } from "../types/Users";
export function useUsersActions({ run, token, setNotice, load }: UsersProps) {
  const assignRole: (e: FormEvent<HTMLFormElement>) => void = (e) => {
    e.preventDefault();
    const d = fields(e);
    void run(async () => {
      const roles = await usuariosService.roles(token);
      const rol = roles.find((r: Rol) => r.id_rol === d.id_rol && r.estado);
      if (!rol) throw new Error("Rol no disponible");
      await usuariosService.asignar(token, {
        id_usuario: d.id_usuario,
        id_rol: rol.id_rol,
        estado: true,
      });
      await load();
      setNotice(
        "Rol asignado. El usuario verá sus permisos al volver a iniciar sesión.",
      );
    });
  };
  return { assignRole };
}
