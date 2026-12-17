"use client";
import type { FormEvent } from "react";

import { fields } from "../../../lib/forms";
import { authService } from "../../auth";
import type { AccessProps } from "../types/Access";
export function useAccessActions({
  auth,
  setAuth,
  run,
  setToken,
  setProfile,
  navigate,
  setNotice,
}: AccessProps) {
  const submitCredentials: (e: FormEvent<HTMLFormElement>) => void = (e) => {
    e.preventDefault();
    const d = fields(e);
    void run(async () => {
      if (auth === "login") {
        const session = await authService.login(null, d);
        const p = await authService.perfil(session.access_token);
        authService.guardarSesion(session.access_token);
        setToken(session.access_token);
        setProfile(p);
        navigate("catalogo");
      } else if (auth === "registro") {
        const result = await authService.registrar(null, d);
        setAuth("verificar");
        setNotice(result.mensaje);
      } else {
        await authService.verificar(null, d);
        setAuth("login");
        setNotice("Correo confirmado. Ya puedes iniciar sesión.");
      }
    });
  };
  const resendCode: (e: FormEvent<HTMLFormElement>) => void = (e) => {
    e.preventDefault();
    const d = fields(e);
    void run(async () => {
      await authService.reenviar(null, d);
      setNotice("Si la cuenta está pendiente, se enviará un nuevo código.");
    });
  };
  return { submitCredentials, resendCode };
}
