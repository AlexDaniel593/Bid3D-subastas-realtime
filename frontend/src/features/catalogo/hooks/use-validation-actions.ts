"use client";
import type { FormEvent } from "react";
import type { Bien } from "../../catalogo";

import { fields } from "../../../lib/forms";
import { catalogoService } from "../../catalogo";
import type { ValidationProps } from "../types/Validation";
export function useValidationActions({
  run,
  token,
  load,
  setNotice,
}: ValidationProps) {
  const validateBien: (e: FormEvent<HTMLFormElement>, b: Bien) => void = (
    e,
    b,
  ) => {
    e.preventDefault();
    const d = fields(e);
    void run(async () => {
      await catalogoService.validar(b.id_bien, token, d, "PATCH");
      await load();
      setNotice("Validación registrada.");
    });
  };
  return { validateBien };
}
