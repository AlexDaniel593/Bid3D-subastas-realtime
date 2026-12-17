import type { ReactNode } from "react";
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <span>◇</span>
      <h3>{children}</h3>
      <p>Los registros aparecerán aquí cuando estén disponibles.</p>
    </div>
  );
}
