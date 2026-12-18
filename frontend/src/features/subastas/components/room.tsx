"use client";
import { money } from "../../../lib/format";

import { Field } from "../../../components/field";

import { Model } from "../../catalogo";
import type { RoomProps } from "../types/Room";
import { useRoomActions } from "../hooks/use-room-actions";
import { motion } from "motion/react";
import { Icon } from "../../../components/icon";
export default function Room(props: RoomProps) {
  const {
    navigate,
    detail,
    selected,
    duration,
    remaining,
    connected,
    offers,
    profile,
    busy,
    role,
  } = props;
  const { placeOffer } = useRoomActions(props);
  if (!selected) return null;
  return (
    <div className="room">
      <section>
        <button className="text-button" onClick={() => navigate("catalogo")}>
          ← Volver al catálogo
        </button>
        {detail && (
          <Model src={detail.archivo_3d_glb} images={detail.imagenes_2d} />
        )}
        <div className="panel">
          <h2>Descripción y condiciones</h2>
          <p>{detail?.ficha_tecnica || "Sin descripción adicional."}</p>
          <p className="muted">
            Precio base {money(selected.precio_base)} · Incremento mínimo{" "}
            {money(selected.incremento_minimo)}
          </p>
        </div>
        <section className="panel room-history">
          <div className="section-row">
            <h2>Ofertas en tiempo real</h2>
            <span
              className={`status ${connected ? "green" : ""}`}
              role="status"
            >
              {connected ? "● Conectado" : "Reconectando…"}
            </span>
          </div>
          <div className="offers">
            {offers.length ? (
              offers.map((o) => (
                <motion.div
                  className="offer"
                  key={o.id_oferta}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.2 }}
                >
                  <span>
                    {o.id_usuario === profile?.id_usuario
                      ? "Tu oferta"
                      : `Postor ${o.id_usuario.slice(0, 6)}`}
                    <small>
                      {new Date(
                        Number(o.server_timestamp_ms),
                      ).toLocaleTimeString("es-EC")}
                    </small>
                  </span>
                  <strong>{money(o.monto_ofrecido)}</strong>
                  <span className="status">{o.estado_oferta}</span>
                </motion.div>
              ))
            ) : (
              <p className="muted">Sé la primera persona en ofertar.</p>
            )}
          </div>
        </section>
      </section>
      <section className="panel live-panel">
        <div className="bid-panel-heading">
          <Icon name="arrow" size={20} />
          <h2>Tu próxima oferta</h2>
          <span className="status">{selected.estado_subasta}</span>
        </div>
        <div className="live-summary">
          <small>OFERTA LÍDER</small>
          <strong>
            {money(
              Number(selected.monto_lider) > 0
                ? selected.monto_lider
                : selected.precio_base,
            )}
          </strong>
          <div className="timer">
            <Icon name="clock" size={18} />
            <span>CIERRE EN</span>
            <b>{duration(remaining)}</b>
          </div>
        </div>
        <form onSubmit={placeOffer}>
          <Field
            label="Tu oferta (USD)"
            name="monto"
            type="number"
            step="0.01"
            min={
              Number(selected.monto_lider)
                ? Number(selected.monto_lider) +
                  Number(selected.incremento_minimo)
                : selected.precio_base
            }
          />
          <button
            disabled={
              busy ||
              !connected ||
              !role("COMPRADOR") ||
              selected.id_proveedor === profile?.id_usuario ||
              remaining === 0 ||
              selected.estado_subasta !== "ACTIVA"
            }
          >
            Confirmar oferta →
          </button>
        </form>
        <p className="hint">
          Una oferta válida en los últimos 60 segundos extiende el cierre 2
          minutos. El saldo del postor superado se libera automáticamente.
        </p>
        <span className="status">{selected.estado_subasta}</span>
      </section>
    </div>
  );
}
