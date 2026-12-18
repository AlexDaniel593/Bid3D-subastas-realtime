"use client";

import { ConfirmDialog } from "../../../components/confirm-dialog";
import { Empty } from "../../../components/empty";
import { ContentSkeleton } from "../../../components/skeleton";
import type { useRoles } from "../hooks/use-roles";

export function Roles({
  manager,
  busy,
}: {
  manager: ReturnType<typeof useRoles>;
  busy: boolean;
}) {
  const {
    roles,
    loading,
    error,
    editor,
    setEditor,
    deleting,
    deleteError,
    confirmDelete,
    save,
    remove,
    retry,
  } = manager;
  const editing = editor && editor !== "new" ? editor : null;
  return (
    <section className="panel roles-catalog" aria-labelledby="roles-heading">
      <div className="section-row">
        <div>
          <span className="eyebrow">GESTIÓN DE ACCESO</span>
          <h2 id="roles-heading">Catálogo de roles</h2>
          <p className="muted">
            Define los roles disponibles para tus participantes.
          </p>
        </div>
        <button
          type="button"
          disabled={busy || loading || !!error}
          onClick={() => setEditor("new")}
        >
          Crear rol
        </button>
      </div>
      {loading ? (
        <ContentSkeleton variant="cards" />
      ) : error ? (
        <div className="alert error" role="alert">
          {error}{" "}
          <button type="button" className="text-button" onClick={retry}>
            Reintentar
          </button>
        </div>
      ) : roles.length ? (
        <ul className="roles-grid">
          {roles.map((role) => (
            <li key={role.id_rol} className="role-card">
              <div className="section-row">
                <strong>{role.nombre}</strong>
                <span
                  className={`verification ${role.estado ? "verified" : ""}`}
                >
                  {role.estado ? "Activo" : "Inactivo"}
                </span>
              </div>
              <p className="muted">{role.descripcion || "Sin descripción"}</p>
              <div className="role-actions">
                <button
                  type="button"
                  className="secondary"
                  disabled={busy}
                  aria-label={`Editar ${role.nombre}`}
                  onClick={() => setEditor(role)}
                >
                  Editar
                </button>
                <button
                  type="button"
                  className="text-button danger-text"
                  disabled={busy}
                  aria-label={`Eliminar ${role.nombre}`}
                  onClick={() => confirmDelete(role)}
                >
                  Eliminar
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>
          Todavía no hay roles. Crea el primero para poder asignarlo.
        </Empty>
      )}
      {editor && (
        <form
          key={editing?.id_rol ?? "new"}
          className="role-form"
          onSubmit={save}
          aria-label={editing ? "Editar rol" : "Crear rol"}
        >
          <h3>{editing ? `Editar ${editing.nombre}` : "Nuevo rol"}</h3>
          <div className="two">
            <label>
              Nombre del rol
              <input
                name="nombre"
                required
                maxLength={50}
                defaultValue={editing?.nombre ?? ""}
                placeholder="Ej. SUPERVISOR"
                disabled={busy}
                autoFocus
              />
            </label>
            <label>
              Descripción
              <input
                name="descripcion"
                maxLength={255}
                defaultValue={editing?.descripcion ?? ""}
                placeholder="Describe su función"
                disabled={busy}
              />
            </label>
          </div>
          <label className="role-state">
            <input
              type="checkbox"
              name="estado"
              defaultChecked={editing?.estado ?? true}
              disabled={busy}
            />
            Rol activo · disponible para asignar
          </label>
          <p className="muted form-note">
            Los permisos se definen en los microservicios. Cambiar el nombre o
            desactivar un rol base (ADMINISTRADOR, COMPRADOR, PROVEEDOR o
            LECTOR) puede quitar acceso a sus usuarios.
          </p>
          <div className="role-actions">
            <button disabled={busy}>
              {busy ? "Guardando…" : "Guardar rol"}
            </button>
            <button
              type="button"
              className="secondary"
              disabled={busy}
              onClick={() => setEditor(null)}
            >
              Cancelar edición
            </button>
          </div>
        </form>
      )}
      <ConfirmDialog
        open={!!deleting}
        title="Eliminar rol"
        busy={busy}
        onCancel={() => confirmDelete(null)}
        onConfirm={remove}
      >
        <p>
          ¿Quieres eliminar <strong>{deleting?.nombre}</strong>? Esta acción es
          permanente.
        </p>
        <p className="muted">
          Un rol con asignaciones de usuarios puede estar protegido por la base
          de datos. Eliminar un rol base puede afectar el acceso a la
          plataforma.
        </p>
        {deleteError && (
          <p className="alert error" role="alert">
            {deleteError}
          </p>
        )}
      </ConfirmDialog>
    </section>
  );
}
