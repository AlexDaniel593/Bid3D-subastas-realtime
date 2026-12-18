"use client";
import { Empty } from "../../../components/empty";
import type { UsersProps } from "../types/Users";
import { useUsersActions } from "../hooks/use-users-actions";
import { useUsersDirectory } from "../hooks/use-users-directory";
import { useRoles } from "../hooks/use-roles";
import { Roles } from "./roles";
import { SectionTabs } from "../../../components/section-tabs";
import { useUsersWorkspace } from "../hooks/use-users-workspace";
export default function Users(props: UsersProps) {
  const { users, busy } = props;
  const { assignRole } = useUsersActions(props);
  const { query, setQuery, filtered, verified } = useUsersDirectory(users);
  const manager = useRoles(props);
  const activeRoles = manager.roles.filter((role) => role.estado);
  const { tab, setTab } = useUsersWorkspace();
  return (
    <div className="users-workspace">
      <div className="workspace-metrics">
        <div>
          <span>Participantes</span>
          <strong>{users.length}</strong>
        </div>
        <div>
          <span>Correos verificados</span>
          <strong>{verified}</strong>
        </div>
        <div>
          <span>Roles disponibles</span>
          <strong>{manager.loading ? "…" : activeRoles.length}</strong>
        </div>
      </div>
      <SectionTabs
        label="Administración de usuarios"
        value={tab}
        onChange={setTab}
        items={[
          { id: "directory", label: "Directorio", count: users.length },
          {
            id: "roles",
            label: "Catálogo de roles",
            count: manager.loading ? undefined : manager.roles.length,
          },
        ]}
      />
      <div className="users-layout" hidden={tab !== "directory"}>
        <section className="panel directory">
          <div className="section-row directory-heading">
            <div>
              <h2>Directorio de participantes</h2>
              <p className="muted">
                {users.length} usuarios · {verified} correos verificados
              </p>
            </div>
            <span className="section-number">01</span>
          </div>
          <div className="directory-search">
            <input
              aria-label="Buscar usuarios"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nombre, usuario o rol"
            />
            <span>{filtered.length} resultados</span>
          </div>
          {filtered.length ? (
            <div className="table-scroll">
              <table className="users-table">
                <thead>
                  <tr>
                    <th>Participante</th>
                    <th>Usuario</th>
                    <th>Roles</th>
                    <th>Correo</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((user) => (
                    <tr key={user.id_usuario}>
                      <td>
                        <div className="person">
                          <span className="person-initials" aria-hidden="true">
                            {user.nombres.charAt(0)}
                            {user.apellidos.charAt(0)}
                          </span>
                          <strong>
                            {user.nombres} {user.apellidos}
                          </strong>
                        </div>
                      </td>
                      <td>
                        <span className="username">@{user.username}</span>
                      </td>
                      <td>
                        <div className="role-list">
                          {user.roles.length ? (
                            user.roles.map((role) => (
                              <span
                                className={`role-chip role-${role.toLowerCase()}`}
                                key={role}
                              >
                                {role}
                              </span>
                            ))
                          ) : (
                            <span className="muted">Sin roles activos</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <span
                          className={`verification ${user.correo_verificado ? "verified" : ""}`}
                        >
                          <i aria-hidden="true" />
                          {user.correo_verificado ? "Verificado" : "Pendiente"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>No se encontraron participantes</Empty>
          )}
        </section>
        <aside className="panel role-editor">
          {manager.error && (
            <div className="alert error" role="alert">
              No se pudieron cargar los roles.{" "}
              <button
                type="button"
                className="text-button"
                onClick={() => setTab("roles")}
              >
                Ver detalle
              </button>
            </div>
          )}
          <span className="eyebrow">GESTIÓN DE ACCESO</span>
          <h2>Asignar un rol</h2>
          <p className="muted">
            Habilita las funciones que necesita cada participante. Sus roles
            actuales se mantienen.
          </p>
          <form onSubmit={assignRole}>
            <label>
              Participante
              <select
                name="id_usuario"
                required
                disabled={busy || !users.length}
              >
                {users.map((user) => (
                  <option key={user.id_usuario} value={user.id_usuario}>
                    {user.nombres} {user.apellidos} · @{user.username}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Rol a incorporar
              <select
                name="id_rol"
                required
                disabled={
                  busy ||
                  manager.loading ||
                  !!manager.error ||
                  !activeRoles.length
                }
              >
                {activeRoles.map((role) => (
                  <option key={role.id_rol} value={role.id_rol}>
                    {role.nombre}
                  </option>
                ))}
              </select>
            </label>
            <button
              disabled={
                busy ||
                !users.length ||
                manager.loading ||
                !!manager.error ||
                !activeRoles.length
              }
            >
              {busy ? "Guardando…" : "Asignar rol"}
            </button>
          </form>
          <div className="form-note">
            <strong>Permisos de cada rol</strong>
            <p>
              <b>Comprador</b> · Recargar saldo y ofertar.
            </p>
            <p>
              <b>Proveedor</b> · Publicar bienes y programar subastas.
            </p>
            <p>
              <b>Administrador</b> · Validar publicaciones y gestionar accesos.
            </p>
          </div>
        </aside>
      </div>
      <div hidden={tab !== "roles"}>
        <Roles manager={manager} busy={busy} />
      </div>
    </div>
  );
}
