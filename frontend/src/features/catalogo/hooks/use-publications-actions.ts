"use client";
import type { FormEvent } from "react";
import type { Bien } from "../../catalogo";

import { fields } from "../../../lib/forms";
import { catalogoService } from "../../catalogo";
import { subastasService } from "../../subastas";
import type { PublicationsProps } from "../types/Publications";
export function usePublicationsActions({
  setError,
  run,
  token,
  load,
  setNotice,
}: PublicationsProps) {
  const publishBien: (e: FormEvent<HTMLFormElement>) => void = (e) => {
    e.preventDefault();
    const form = e.currentTarget,
      data = new FormData(form),
      file = data.get("modelo_3d") as File;
    if (file.size > 15 * 1024 * 1024) {
      setError("El modelo no puede superar 15 MB.");
      return;
    }
    void run(async () => {
      await catalogoService.crear(token, data);
      form.reset();
      await load();
      setNotice("Bien enviado a validación.");
    });
  };
  const updateBien: (e: FormEvent<HTMLFormElement>, b: Bien) => void = (
    e,
    b,
  ) => {
    e.preventDefault();
    const d = fields(e);
    void run(async () => {
      await catalogoService.editar(b.id_bien, token, d, "PATCH");
      await load();
      setNotice("Ficha actualizada. El bien vuelve a revisión técnica.");
    });
  };
  const scheduleAuction: (e: FormEvent<HTMLFormElement>, b: Bien) => void = (
    e,
    b,
  ) => {
    e.preventDefault();
    const d = fields(e);
    void run(async () => {
      await subastasService.crear(token, {
        id_bien: b.id_bien,
        precio_base: d.precio_base,
        incremento_minimo: d.incremento_minimo,
        fecha_inicio: new Date(d.fecha_inicio).toISOString(),
        fecha_fin_programada: new Date(d.fecha_fin_programada).toISOString(),
      });
      setNotice("Subasta programada correctamente.");
    });
  };
  return { publishBien, updateBien, scheduleAuction };
}
