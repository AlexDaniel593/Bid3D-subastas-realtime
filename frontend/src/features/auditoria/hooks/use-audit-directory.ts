"use client";
import { useMemo, useState } from "react";
import type { Auditoria } from "../types";
export function useAuditDirectory(audit: Auditoria[]) {
  const [query, setQuery] = useState("");
  const [operation, setOperation] = useState("");
  const filtered = useMemo(
    () =>
      audit.filter(
        (row) =>
          (!operation || row.tipo_movimiento === operation) &&
          [
            row.detalle,
            row.id_usuario,
            row.id_subasta,
            row.tipo_movimiento,
          ].some((value) =>
            value?.toLowerCase().includes(query.trim().toLowerCase()),
          ),
      ),
    [audit, query, operation],
  );
  return {
    query,
    setQuery,
    operation,
    setOperation,
    filtered,
    operations: [...new Set(audit.map((row) => row.tipo_movimiento))],
    participants: new Set(audit.map((row) => row.id_usuario)).size,
  };
}
