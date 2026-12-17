"use client";
import type { FormEvent } from "react";

import { fields } from "../../../lib/forms";
import type { RoomProps } from "../types/Room";
export function useRoomActions({
  selected,
  connected,
  run,
  pending,
  socket,
  setSelected,
  setNotice,
}: RoomProps) {
  if (!selected) throw new Error("Subasta no seleccionada");
  const placeOffer: (e: FormEvent<HTMLFormElement>) => void = (e) => {
    e.preventDefault();
    const d = fields(e);
    void run(async () => {
      const path = selected.id_subasta;
      pending.current[path + d.monto] ??= crypto.randomUUID();
      if (!socket.current || !connected)
        throw new Error("Espera a que se restablezca la conexión con la sala.");
      const result = await socket.current
        .timeout(10000)
        .emitWithAck("oferta.crear", {
          id_subasta: selected.id_subasta,
          monto: d.monto,
          id_solicitud: pending.current[path + d.monto],
        });
      if (!result.ok) throw new Error(result.message);
      delete pending.current[path + d.monto];
      setSelected({
        ...result.datos.subasta,
        monto_lider: result.datos.oferta.monto_ofrecido,
        server_timestamp_ms: selected.server_timestamp_ms,
      });
      setNotice(
        "Tu oferta fue registrada. El monto queda retenido mientras seas líder.",
      );
    });
  };
  return { placeOffer };
}
