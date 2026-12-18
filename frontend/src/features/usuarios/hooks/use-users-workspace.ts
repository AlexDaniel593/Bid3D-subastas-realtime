"use client";
import { useState } from "react";
export function useUsersWorkspace() {
  const [tab, setTab] = useState("directory");
  return { tab, setTab };
}
