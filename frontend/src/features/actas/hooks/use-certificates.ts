"use client";

import { useState } from "react";
import type { Acta } from "../types";

export function useCertificates(actas: Acta[]) {
  const [selectedId, select] = useState<string | null>(null);
  return {
    selected: actas.find((acta) => acta.id_acta === selectedId) ?? actas[0],
    select,
  };
}
