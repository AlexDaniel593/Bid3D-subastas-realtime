"use client";
import type { Dispatch, RefObject, SetStateAction } from "react";
import { useEffect } from "react";
import type { Socket } from "socket.io-client";
import * as subastasService from "../services";
import type { Ack, Auction, Oferta } from "../types";
type State<T> = Dispatch<SetStateAction<T>>;
interface Options {
  selected: Auction | null;
  token: string | null;
  socket: RefObject<Socket | null>;
  setSelected: State<Auction | null>;
  setOffers: State<Oferta[]>;
  setClock: State<number>;
  setConnected: State<boolean>;
  setError: State<string>;
  setNotice: State<string>;
  setNow: State<number>;
}
export function useLiveRoom({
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
}: Options) {
  useEffect(() => {
    if (!selected || !token) return;
    const s = subastasService.conectar(token);
    socket.current = s;
    const refresh = async () => {
      try {
        const [a, o] = await Promise.all([
          subastasService.detalle(selected.id_subasta, token),
          subastasService.ofertas(selected.id_subasta, token),
        ]);
        setSelected(a);
        setOffers(o);
        setClock(Number(a.server_timestamp_ms) - Date.now());
      } catch (e) {
        setError(String(e));
      }
    };
    s.on("sesion.lista", () => {
      s.emit(
        "subasta.unirse",
        { id_subasta: selected.id_subasta },
        (ack: Ack<Auction>) => {
          if (!ack.ok) setError(ack.message);
          else {
            setConnected(true);
            void refresh();
          }
        },
      );
    });
    s.on("subasta.iniciada", () => {
      void refresh();
    });
    s.on("oferta.nueva", () => {
      void refresh();
    });
    s.on("subasta.cerrada", () => {
      setNotice(
        "La subasta finalizó. Puedes consultar el resultado y su acta.",
      );
      void refresh();
    });
    s.on("notificacion", () =>
      setNotice("Tienes una nueva notificación de tu subasta."),
    );
    s.on("disconnect", () => setConnected(false));
    s.on("connect_error", () => setConnected(false));
    s.on("sesion.error", () => {
      setError("Sesión inválida para la sala. Vuelve a iniciar sesión.");
      setConnected(false);
    });
    void refresh();
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearInterval(t);
      s.disconnect();
      socket.current = null;
      setConnected(false);
    };
  }, [selected?.id_subasta, token]);
}
