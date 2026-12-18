"use client";
import { useMemo, useState } from "react";
import type { Bien } from "../types";
export function usePublicationsWorkspace(bienes: Bien[]) {
  const [view, setView] = useState("list");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const filtered = useMemo(
    () =>
      bienes.filter(
        (bien) =>
          (!status || bien.estado_aprobacion === status) &&
          `${bien.nombre_articulo} ${bien.categoria}`
            .toLocaleLowerCase("es")
            .includes(query.trim().toLocaleLowerCase("es")),
      ),
    [bienes, query, status],
  );
  return { view, setView, query, setQuery, status, setStatus, filtered };
}
