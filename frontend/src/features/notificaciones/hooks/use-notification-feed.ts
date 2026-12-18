"use client";
import { useMemo, useState } from "react";
import type { Notificacion } from "../types";
export function useNotificationFeed(notifications: Notificacion[]) {
  const [filter, setFilter] = useState("all");
  const filtered = useMemo(
    () =>
      notifications.filter(
        (item) => filter === "all" || item.tipo.startsWith(filter + "."),
      ),
    [notifications, filter],
  );
  const offers = notifications.filter((item) =>
    item.tipo.startsWith("oferta."),
  ).length;
  const auctions = notifications.filter((item) =>
    item.tipo.startsWith("subasta."),
  ).length;
  return { filter, setFilter, filtered, offers, auctions };
}
