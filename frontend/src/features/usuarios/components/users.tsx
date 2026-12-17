"use client";

import { Table } from "../../../components/table";

import type { UsersProps } from "../types/Users";
import { useUsersActions } from "../hooks/use-users-actions";
export default function Users(props: UsersProps) {
  const { users, busy } = props;
  const { assignRole } = useUsersActions(props);
  return (
    <section className="panel">
      <Table
        rows={users}
        columns={["username", "nombres", "apellidos", "correo_verificado"]}
      />
      <h2>Asignar rol a un participante</h2>
      <form className="narrow" onSubmit={assignRole}>
        <label>
          Usuario
          <select name="id_usuario">
            {users.map((u) => (
              <option key={u.id_usuario} value={u.id_usuario}>
                {u.username}
              </option>
            ))}
          </select>
        </label>
        <label>
          Rol
          <select name="rol">
            <option>COMPRADOR</option>
            <option>PROVEEDOR</option>
            <option>ADMINISTRADOR</option>
          </select>
        </label>
        <button disabled={busy || !users.length}>Asignar rol</button>
      </form>
    </section>
  );
}
