"use client";

import { useMemo, useState } from "react";
import type { Auction } from "../../subastas";
import type { Bien } from "../types";
import type { CatalogProps } from "../types/Catalog";

export interface CatalogEntry {
  bien: Bien;
  auction?: Auction;
  price: number;
}
type Sort = "original" | "price-asc" | "price-desc" | "name";

export function useCatalogDirectory({
  bienes,
  auctions,
  profile,
  filtered,
  onlyActive,
}: CatalogProps) {
  const [sort, setSort] = useState<Sort>("original");
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const source = useMemo<CatalogEntry[]>(() => {
    if (!profile)
      return bienes.map((bien) => ({
        bien,
        price: Number(bien.precio_sugerido),
      }));
    return auctions.flatMap((auction) => {
      const bien = bienes.find((item) => item.id_bien === auction.id_bien);
      return bien
        ? [
            {
              bien,
              auction,
              price:
                Number(auction.monto_lider) > 0
                  ? Number(auction.monto_lider)
                  : Number(auction.precio_base),
            },
          ]
        : [];
    });
  }, [bienes, auctions, profile]);
  const entries = useMemo(() => {
    const ids = new Set(filtered.map((bien) => bien.id_bien));
    const result = source.filter(
      ({ bien, auction }) =>
        ids.has(bien.id_bien) &&
        (!profile || !onlyActive || auction?.estado_subasta === "ACTIVA"),
    );
    if (sort === "price-asc") result.sort((a, b) => a.price - b.price);
    if (sort === "price-desc") result.sort((a, b) => b.price - a.price);
    if (sort === "name")
      result.sort((a, b) =>
        a.bien.nombre_articulo.localeCompare(b.bien.nombre_articulo, "es"),
      );
    return result;
  }, [source, filtered, profile, onlyActive, sort]);
  const categories = useMemo(
    () =>
      Array.from(
        new Set(source.map(({ bien }) => bien.categoria).filter(Boolean)),
      )
        .sort((a, b) => a.localeCompare(b, "es"))
        .map((name) => ({
          name,
          count: source.filter(({ bien }) => bien.categoria === name).length,
        })),
    [source],
  );
  const changeSort = (value: string) => {
    if (
      value === "original" ||
      value === "price-asc" ||
      value === "price-desc" ||
      value === "name"
    )
      setSort(value);
  };
  return {
    entries,
    categories,
    sort,
    changeSort,
    total: source.length,
    layout,
    setLayout,
  };
}
