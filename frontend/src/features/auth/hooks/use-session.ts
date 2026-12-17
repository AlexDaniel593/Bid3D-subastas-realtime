"use client";
import type { Dispatch, SetStateAction } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import * as authService from "../services";
import type { Profile } from "../types";
export function useSession(
  onLogout: () => void,
  setNotice: Dispatch<SetStateAction<string>>,
) {
  const [token, setToken] = useState<string | null>(null),
    [profile, setProfile] = useState<Profile | null>(null),
    [ready, setReady] = useState(false);

  const callback = useRef(onLogout);
  callback.current = onLogout;
  const role = (...names: string[]) =>
    !!profile?.roles.some((r) => names.includes(r));
  const logout = useCallback(() => {
    authService.limpiarSesion();
    setToken(null);
    setProfile(null);
    callback.current();
  }, []);
  useEffect(() => {
    const stored = authService.leerSesion();
    if (stored)
      authService
        .perfil(stored)
        .then((p) => {
          setToken(stored);
          setProfile(p);
        })
        .catch(() => logout())
        .finally(() => setReady(true));
    else setReady(true);
  }, [logout]);

  useEffect(() => {
    if (!token) return;
    let timeout: ReturnType<typeof setTimeout>;
    const reset = () => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        logout();
        setNotice("La sesión se cerró por inactividad.");
      }, 15 * 60000);
    };
    reset();
    for (const event of ["pointerdown", "keydown"])
      window.addEventListener(event, reset);
    const expiry = setInterval(() => {
      try {
        const payload: unknown = JSON.parse(
          atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
        );
        if (
          payload &&
          typeof payload === "object" &&
          "exp" in payload &&
          typeof payload.exp === "number" &&
          payload.exp * 1000 <= Date.now()
        ) {
          logout();
          setNotice("Tu sesión expiró. Inicia sesión otra vez.");
        }
      } catch {
        logout();
      }
    }, 10000);
    return () => {
      clearInterval(expiry);
      clearTimeout(timeout);
      for (const event of ["pointerdown", "keydown"])
        window.removeEventListener(event, reset);
    };
  }, [token, logout]);

  return { token, setToken, profile, setProfile, ready, role, logout };
}
