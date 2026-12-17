"use client";
import { useRef } from "react";
import { recargar } from "../services";
export function useRecharge(token: string | null) {
  const pending = useRef<Record<string, string>>({});
  return async (monto: string) => {
    pending.current[monto] ??= crypto.randomUUID();
    const result = await recargar(token, {
      monto,
      id_solicitud: pending.current[monto],
    });
    delete pending.current[monto];
    return result;
  };
}
