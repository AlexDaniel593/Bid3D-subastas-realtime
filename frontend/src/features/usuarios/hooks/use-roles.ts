"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { usuariosService } from "../index";
import type { Rol } from "../types";
import type { UsersProps } from "../types/Users";

export function useRoles({ token, run, setNotice, load }: UsersProps) {
  const [roles, setRoles] = useState<Rol[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editor, setEditor] = useState<Rol | "new" | null>(null);
  const [deleting, setDeleting] = useState<Rol | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const refresh = useCallback(async () => {
    const result = await usuariosService.roles(token);
    setRoles(result);
  }, [token]);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setError("");
    usuariosService
      .roles(token)
      .then((result) => {
        if (current) setRoles(result);
      })
      .catch((cause: unknown) => {
        if (current)
          setError(
            cause instanceof Error
              ? cause.message
              : "No se pudieron cargar los roles",
          );
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [token]);

  const retry = () => {
    setLoading(true);
    setError("");
    void refresh()
      .catch((cause: unknown) => {
        setError(
          cause instanceof Error
            ? cause.message
            : "No se pudieron cargar los roles",
        );
      })
      .finally(() => setLoading(false));
  };

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editor) return;
    const data = new FormData(event.currentTarget);
    const input = {
      nombre: String(data.get("nombre") ?? "").trim(),
      descripcion: String(data.get("descripcion") ?? "").trim(),
      estado: data.get("estado") === "on",
    };
    void run(async () => {
      if (!input.nombre) throw new Error("Escribe el nombre del rol");
      if (editor === "new") await usuariosService.crearRol(token, input);
      else await usuariosService.actualizarRol(token, editor.id_rol, input);
      setEditor(null);
      await Promise.all([refresh(), load()]);
      setNotice(
        editor === "new"
          ? "Rol creado."
          : "Rol actualizado. Los usuarios verán sus permisos al volver a iniciar sesión.",
      );
    });
  };

  const remove = () => {
    if (!deleting) return;
    setDeleteError("");
    void run(async () => {
      try {
        await usuariosService.eliminarRol(token, deleting.id_rol);
      } catch (cause) {
        const detail =
          cause instanceof Error ? cause.message : "Error de conexión";
        setDeleteError(
          `No se pudo eliminar el rol. Si tiene asignaciones de usuarios, deben retirarse antes. ${detail}`,
        );
        return;
      }
      setDeleting(null);
      if (editor !== "new" && editor?.id_rol === deleting.id_rol)
        setEditor(null);
      await Promise.all([refresh(), load()]);
      setNotice("Rol eliminado.");
    });
  };

  const confirmDelete = (role: Rol | null) => {
    setDeleteError("");
    setDeleting(role);
  };
  return {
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
  };
}
