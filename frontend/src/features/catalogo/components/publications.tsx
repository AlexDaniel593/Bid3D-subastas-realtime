"use client";

import { Field } from "../../../components/field";
import { Empty } from "../../../components/empty";

import type { PublicationsProps } from "../types/Publications";
import { usePublicationsActions } from "../hooks/use-publications-actions";
import { usePublicationsWorkspace } from "../hooks/use-publications-workspace";
import { SectionTabs } from "../../../components/section-tabs";
import { Icon } from "../../../components/icon";
import { money } from "../../../lib/format";
export default function Publications(props: PublicationsProps) {
  const { busy, bienes } = props;
  const workspace = usePublicationsWorkspace(bienes);
  const { publishBien, updateBien, scheduleAuction } =
    usePublicationsActions(props);
  return (
    <div className="publications-workspace">
      <div className="workspace-toolbar">
        <SectionTabs
          label="Vistas de publicaciones"
          value={workspace.view}
          onChange={workspace.setView}
          items={[
            { id: "list", label: "Mis artículos", count: bienes.length },
            { id: "create", label: "Publicar artículo" },
          ]}
        />
        <button
          type="button"
          onClick={() =>
            workspace.setView(workspace.view === "create" ? "list" : "create")
          }
        >
          <Icon name={workspace.view === "create" ? "grid" : "plus"} />
          {workspace.view === "create" ? "Ver mis artículos" : "Nuevo artículo"}
        </button>
      </div>
      <section
        className="panel publication-create"
        hidden={workspace.view !== "create"}
      >
        <span className="eyebrow">NUEVA PUBLICACIÓN</span>
        <h2>Que tu artículo encuentre su próximo dueño</h2>
        <p className="muted">
          Presenta tu artículo con un modelo 3D y sus mejores detalles. Tras la
          aprobación, podrás abrir su subasta.
        </p>
        <form onSubmit={publishBien}>
          <Field
            label="Nombre del artículo"
            name="nombre_articulo"
            minLength={3}
            maxLength={150}
          />
          <div className="two">
            <Field label="Categoría" name="categoria" maxLength={50} />
            <Field
              label="Precio sugerido (USD)"
              name="precio_sugerido"
              type="number"
              min="0.01"
              step="0.01"
            />
          </div>
          <label>
            Descripción y condiciones
            <textarea name="ficha_tecnica" rows={4} />
          </label>
          <Field
            label="Modelo 3D · GLB/glTF · hasta 15 MB"
            name="modelo_3d"
            type="file"
            accept=".glb,.gltf"
          />
          <Field
            label="Imágenes de apoyo (opcional)"
            name="imagenes_2d"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple
            required={false}
          />
          <button disabled={busy}>Enviar a validación →</button>
        </form>
      </section>
      <section
        className="panel publication-directory"
        hidden={workspace.view !== "list"}
      >
        <div className="section-row">
          <h2>Mis publicaciones</h2>
          <span className="count-badge">{bienes.length}</span>
        </div>
        <div className="directory-controls">
          <input
            aria-label="Buscar mis publicaciones"
            placeholder="Buscar por artículo o categoría"
            value={workspace.query}
            onChange={(event) => workspace.setQuery(event.target.value)}
          />
          <select
            aria-label="Estado de publicación"
            value={workspace.status}
            onChange={(event) => workspace.setStatus(event.target.value)}
          >
            <option value="">Todos los estados</option>
            {Array.from(
              new Set(bienes.map((bien) => bien.estado_aprobacion)),
            ).map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="publication-items">
          {workspace.filtered.length ? (
            workspace.filtered.map((b) => (
              <div className="publication" key={b.id_bien}>
                <div className="publication-item-heading">
                  <div className="publication-item-icon">
                    <Icon name="box" size={24} />
                  </div>
                  <div>
                    <span className="muted">
                      {b.categoria || "Sin categoría"}
                    </span>
                    <h3>{b.nombre_articulo}</h3>
                  </div>
                  <span
                    className={`status ${b.estado_aprobacion === "APROBADO" ? "green" : ""}`}
                  >
                    {b.estado_aprobacion}
                  </span>
                </div>
                <div className="publication-item-price">
                  <span>Precio sugerido</span>
                  <strong>{money(b.precio_sugerido)}</strong>
                </div>
                {b.observaciones_validacion && (
                  <p>{b.observaciones_validacion}</p>
                )}
                <details>
                  <summary>Editar ficha del bien</summary>
                  <form onSubmit={(e) => updateBien(e, b)}>
                    <Field
                      label="Nombre del artículo"
                      name="nombre_articulo"
                      defaultValue={b.nombre_articulo}
                      minLength={3}
                      maxLength={150}
                    />
                    <Field
                      label="Categoría"
                      name="categoria"
                      defaultValue={b.categoria || ""}
                      maxLength={50}
                    />
                    <Field
                      label="Precio sugerido"
                      name="precio_sugerido"
                      type="number"
                      step="0.01"
                      min="0.01"
                      defaultValue={b.precio_sugerido}
                    />
                    <label>
                      Descripción
                      <textarea
                        name="ficha_tecnica"
                        defaultValue={b.ficha_tecnica || ""}
                        rows={3}
                      />
                    </label>
                    <button className="secondary" disabled={busy}>
                      Actualizar ficha
                    </button>
                  </form>
                </details>
                {b.estado_aprobacion === "APROBADO" && (
                  <form onSubmit={(e) => scheduleAuction(e, b)}>
                    <div className="two">
                      <Field
                        label="Precio base"
                        name="precio_base"
                        type="number"
                        step="0.01"
                        min="0.01"
                        defaultValue={b.precio_sugerido}
                      />
                      <Field
                        label="Incremento mínimo"
                        name="incremento_minimo"
                        type="number"
                        step="0.01"
                        min="0.01"
                        defaultValue="1"
                      />
                    </div>
                    <Field
                      label="Inicio (hora local)"
                      name="fecha_inicio"
                      type="datetime-local"
                    />
                    <Field
                      label="Cierre (hora local)"
                      name="fecha_fin_programada"
                      type="datetime-local"
                    />
                    <button className="secondary" disabled={busy}>
                      Programar subasta
                    </button>
                  </form>
                )}
              </div>
            ))
          ) : (
            <Empty>
              {bienes.length
                ? "No hay artículos con estos filtros"
                : "Tu primera publicación empieza aquí"}
            </Empty>
          )}
        </div>
      </section>
    </div>
  );
}
