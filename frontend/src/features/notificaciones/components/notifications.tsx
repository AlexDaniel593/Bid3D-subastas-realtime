"use client";

import { Empty } from "../../../components/empty";

import type { NotificationsProps } from "../types/Notifications";

export default function Notifications(props: NotificationsProps) {
  const { notifications } = props;
  return (
    <section className="panel">
      {notifications.length ? (
        notifications.map((n) => (
          <div className="acta-row" key={n.id_notificacion}>
            <span className="document-icon">◉</span>
            <div>
              <h3>
                {{
                  "oferta.superada": "Tu oferta fue superada",
                  "subasta.cerrada": "Subasta finalizada",
                  "subasta.iniciada": "La subasta ha comenzado",
                  "oferta.nueva": "Nueva oferta registrada",
                  "subasta.programada": "Subasta programada",
                }[n.tipo] || n.tipo.replaceAll(".", " ")}
              </h3>
              <p>{new Date(n.fecha_creacion).toLocaleString("es-EC")}</p>
              <small>
                {n.datos?.id_subasta ||
                  n.datos?.id_oferta ||
                  "Evento de subasta"}
              </small>
            </div>
          </div>
        ))
      ) : (
        <Empty>No tienes notificaciones</Empty>
      )}
    </section>
  );
}
