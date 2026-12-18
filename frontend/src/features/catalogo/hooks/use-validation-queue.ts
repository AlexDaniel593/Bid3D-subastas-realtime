"use client";
import { useState } from "react";
import type { Bien } from "../types";
export function useValidationQueue(bienes: Bien[]) {
  const [selectedId, select] = useState<string | null>(null);
  return {
    selected: bienes.find((bien) => bien.id_bien === selectedId) ?? bienes[0],
    select,
  };
}
