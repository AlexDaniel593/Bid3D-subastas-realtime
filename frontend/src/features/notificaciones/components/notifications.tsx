"use client";

import { Empty } from "../../../components/empty";
import { AnimatedView } from "../../../components/animated-view";

import type { NotificationsProps } from "../types/Notifications";

export default function Notifications(props: NotificationsProps) {
  const { notifications } = props;
  return (
    <section className="panel notifications-panel">
      <div className="section-row">
        <div>
          <span className="eyebrow">ACTIVIDAD DE TUS SUBASTAS</span>
          <h2>Tu bandeja de eventos</h2>
        </div>
        <span className="count-badge">
          {notifications.length} en esta página
        </span>
      </div>
      {notifications.length ? (
        notifications.map((n, index) => (
          <AnimatedView
            className="acta-row notification-row"
            key={n.id_notificacion}
            delay={Math.min(index, 5) * 0.03}
          >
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
              <small
                className="notification-reference"
                title={n.datos?.id_subasta || n.datos?.id_oferta}
              >
                {n.datos?.id_subasta ||
                  n.datos?.id_oferta ||
                  "Evento de subasta"}
              </small>
            </div>
          </AnimatedView>
        ))
      ) : (
        <Empty>No tienes notificaciones</Empty>
      )}
    </section>
  );
}
