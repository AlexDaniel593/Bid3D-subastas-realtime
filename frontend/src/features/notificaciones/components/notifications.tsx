"use client";
import { Empty } from "../../../components/empty";
import { AnimatedView } from "../../../components/animated-view";
import { Icon } from "../../../components/icon";
import { SectionTabs } from "../../../components/section-tabs";
import { useNotificationFeed } from "../hooks/use-notification-feed";
import type { NotificationsProps } from "../types/Notifications";

export default function Notifications({ notifications }: NotificationsProps) {
  const { filter, setFilter, filtered, offers, auctions } =
    useNotificationFeed(notifications);
  return (
    <div className="notifications-workspace">
      <aside className="notification-summary">
        <span className="summary-icon">
          <Icon name="bell" size={28} />
        </span>
        <span className="eyebrow">TU ACTIVIDAD</span>
        <h2>
          Lo que pasa
          <br />
          en tus subastas.
        </h2>
        <p>Consulta las ofertas y los eventos asociados a tu participación.</p>
        <dl>
          <div>
            <dt>Eventos en esta página</dt>
            <dd>{notifications.length}</dd>
          </div>
          <div>
            <dt>Ofertas</dt>
            <dd>{offers}</dd>
          </div>
          <div>
            <dt>Subastas</dt>
            <dd>{auctions}</dd>
          </div>
        </dl>
      </aside>
      <section className="panel notifications-panel">
        <div className="section-row">
          <h2>Bandeja de notificaciones</h2>
          <span className="count-badge">{filtered.length}</span>
        </div>
        <SectionTabs
          label="Filtrar notificaciones"
          value={filter}
          onChange={setFilter}
          items={[
            { id: "all", label: "Todos", count: notifications.length },
            { id: "oferta", label: "Ofertas", count: offers },
            { id: "subasta", label: "Subastas", count: auctions },
          ]}
        />
        <div className="notification-feed">
          {filtered.length ? (
            filtered.map((notification, index) => (
              <AnimatedView
                className="notification-event"
                key={notification.id_notificacion}
                delay={Math.min(index, 5) * 0.025}
              >
                <div className="notification-event-icon">
                  <Icon
                    name={
                      notification.tipo.startsWith("oferta.")
                        ? "arrow"
                        : "clock"
                    }
                    size={19}
                  />
                </div>
                <div>
                  <h3>
                    {{
                      "oferta.superada": "Tu oferta fue superada",
                      "subasta.cerrada": "Subasta finalizada",
                      "subasta.iniciada": "La subasta ha comenzado",
                      "oferta.nueva": "Nueva oferta registrada",
                      "subasta.programada": "Subasta programada",
                    }[notification.tipo] ||
                      notification.tipo.replaceAll(".", " ")}
                  </h3>
                  <time dateTime={notification.fecha_creacion}>
                    {new Date(notification.fecha_creacion).toLocaleString(
                      "es-EC",
                      { dateStyle: "medium", timeStyle: "short" },
                    )}
                  </time>
                  <span
                    className="notification-reference"
                    title={
                      notification.datos?.id_subasta ||
                      notification.datos?.id_oferta
                    }
                  >
                    {notification.datos?.id_subasta
                      ? `Subasta · ${notification.datos.id_subasta.slice(0, 8).toUpperCase()}`
                      : notification.datos?.id_oferta
                        ? `Oferta · ${notification.datos.id_oferta.slice(0, 8).toUpperCase()}`
                        : "Evento de subasta"}
                  </span>
                </div>
              </AnimatedView>
            ))
          ) : (
            <Empty>No hay eventos en esta vista</Empty>
          )}
        </div>
      </section>
    </div>
  );
}
