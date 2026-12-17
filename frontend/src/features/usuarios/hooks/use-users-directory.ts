"use client";
import { useMemo, useState } from "react";
import type { Usuario } from "../types";
export function useUsersDirectory(users: Usuario[]) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("es");
    return users.filter((user) =>
      [user.username, user.nombres, user.apellidos, ...user.roles].some(
        (value) => value.toLocaleLowerCase("es").includes(term),
      ),
    );
  }, [users, query]);
  return {
    query,
    setQuery,
    filtered,
    verified: users.filter((user) => user.correo_verificado).length,
  };
}
