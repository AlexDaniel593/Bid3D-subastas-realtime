"use client";
import { useRecharge } from "../../../features/saldo/hooks/use-recharge";
import { useLiveRoom } from "../../../features/subastas/hooks/use-live-room";
import { useSession } from "../../../features/auth/hooks/use-session";

import { useCallback, useEffect, useRef, useState } from "react";
import { Socket } from "socket.io-client";

import { catalogoService } from "../../../features/catalogo";
import { subastasService } from "../../../features/subastas";
import { saldoService } from "../../../features/saldo";
import { actasService } from "../../../features/actas";
import { notificacionesService } from "../../../features/notificaciones";
import { auditoriaService } from "../../../features/auditoria";
import { usuariosService } from "../../../features/usuarios";

import type { Bien } from "../../../features/catalogo";
import type { Auction, Oferta } from "../../../features/subastas";
import type { Saldo } from "../../../features/saldo";
import type { Acta } from "../../../features/actas";
import type { Notificacion } from "../../../features/notificaciones";
import type { Auditoria } from "../../../features/auditoria";
import type { Usuario } from "../../../features/usuarios";

export function usePlatform() {
  const [view, setView] = useState("catalogo"),
    [auth, setAuth] = useState("login"),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(false);
  const [loadedView, setLoadedView] = useState("");
  const [bienes, setBienes] = useState<Bien[]>([]),
    [auctions, setAuctions] = useState<Auction[]>([]),
    [actas, setActas] = useState<Acta[]>([]),
    [notifications, setNotifications] = useState<Notificacion[]>([]),
    [audit, setAudit] = useState<Auditoria[]>([]),
    [users, setUsers] = useState<Usuario[]>([]),
    [saldo, setSaldo] = useState<Saldo | null>(null),
    [selected, setSelected] = useState<Auction | null>(null),
    [detail, setDetail] = useState<Bien | null>(null),
    [offers, setOffers] = useState<Oferta[]>([]);
  const [search, setSearch] = useState(""),
    [category, setCategory] = useState(""),
    [onlyActive, setOnlyActive] = useState(false),
    [offset, setOffset] = useState(0),
    [connected, setConnected] = useState(false),
    [now, setNow] = useState(Date.now()),
    [clock, setClock] = useState(0);
  const socket = useRef<Socket | null>(null),
    pending = useRef<Record<string, string>>({});
  const { token, setToken, profile, setProfile, ready, role, logout } =
    useSession(() => {
      setSaldo(null);
      setSelected(null);
      setView("catalogo");
      socket.current?.disconnect();
    }, setNotice);
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await fn();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "No se pudo completar la operación",
      );
    } finally {
      setBusy(false);
    }
  };
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (view === "catalogo") {
        setBienes(await catalogoService.listar());
        if (token) setAuctions(await subastasService.listar(offset, token));
        else setAuctions([]);
      }
      if (!token) return;
      if (view === "saldo") setSaldo(await saldoService.obtener(token));
      if (view === "actas") setActas(await actasService.listar(offset, token));
      if (view === "avisos")
        setNotifications(await notificacionesService.listar(offset, token));
      if (view === "publicar") setBienes(await catalogoService.propios(token));
      if (view === "validaciones")
        setBienes(await catalogoService.pendientes(token));
      if (view === "auditoria")
        setAudit(await auditoriaService.listar(offset, token));
      if (view === "usuarios") setUsers(await usuariosService.listar(token));
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Error de conexión con la plataforma",
      );
    } finally {
      setLoadedView(view);
      setLoading(false);
    }
  }, [view, token, offset]);
  useEffect(() => {
    void load();
  }, [load]);
  useLiveRoom({
    selected,
    token,
    socket,
    setSelected,
    setOffers,
    setClock,
    setConnected,
    setError,
    setNotice,
    setNow,
  });
  const navigate = (next: string) => {
    if (next === view) {
      void load();
      return;
    }
    setLoading(true);
    setSelected(null);
    setDetail(null);
    setOffset(0);
    setError("");
    setNotice("");
    setActas([]);
    setNotifications([]);
    setAudit([]);
    setUsers([]);
    setView(next);
  };
  const enter = (a: Auction) =>
    run(async () => {
      setDetail(await catalogoService.detalle(a.id_bien));
      setSelected(a);
      setView("sala");
    });
  const transact = useRecharge(token);
  async function download(id: string) {
    await run(async () => {
      await actasService.descargar(id, token);
      setNotice("Acta descargada. Integridad SHA-256 verificada.");
    });
  }
  const rows =
    view === "actas"
      ? actas
      : view === "avisos"
        ? notifications
        : view === "auditoria"
          ? audit
          : users;
  const menu = [
    ["catalogo", "Catálogo"],
    ...(role("COMPRADOR") ? [["saldo", "Mi saldo"]] : []),
    ...(profile
      ? [
          ["actas", "Mis actas"],
          ["avisos", "Notificaciones"],
        ]
      : []),
    ...(role("PROVEEDOR", "ADMINISTRADOR")
      ? [["publicar", "Mis publicaciones"]]
      : []),
    ...(role("ADMINISTRADOR")
      ? [
          ["validaciones", "Validaciones"],
          ["auditoria", "Auditoría"],
          ["usuarios", "Usuarios y roles"],
        ]
      : []),
  ];
  const filtered = bienes.filter(
    (b) =>
      b.nombre_articulo.toLowerCase().includes(search.toLowerCase()) &&
      (!category || b.categoria === category),
  );
  const remaining = selected
    ? Math.max(0, +new Date(selected.fecha_fin_programada) - now - clock)
    : 0;
  const duration = (ms: number) =>
    `${Math.floor(ms / 3600000)
      .toString()
      .padStart(
        2,
        "0",
      )}:${Math.floor(ms / 60000) % 60 < 10 ? "0" : ""}${Math.floor(ms / 60000) % 60}:${Math.floor(ms / 1000) % 60 < 10 ? "0" : ""}${Math.floor(ms / 1000) % 60}`;

  return {
    view,
    setView,
    auth,
    setAuth,
    error,
    setError,
    notice,
    setNotice,
    busy,
    setBusy,
    loading,
    loadedView,
    setLoading,
    bienes,
    setBienes,
    auctions,
    setAuctions,
    actas,
    setActas,
    notifications,
    setNotifications,
    audit,
    setAudit,
    users,
    setUsers,
    saldo,
    setSaldo,
    selected,
    setSelected,
    detail,
    setDetail,
    offers,
    setOffers,
    search,
    setSearch,
    category,
    setCategory,
    onlyActive,
    setOnlyActive,
    offset,
    setOffset,
    connected,
    setConnected,
    now,
    setNow,
    clock,
    setClock,
    socket,
    pending,
    token,
    setToken,
    profile,
    setProfile,
    ready,
    role,
    logout,
    run,
    load,
    navigate,
    enter,
    transact,
    download,
    rows,
    menu,
    filtered,
    remaining,
    duration,
  };
}
