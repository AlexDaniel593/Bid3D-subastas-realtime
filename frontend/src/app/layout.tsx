import type { Metadata } from "next";
import "../styles/globals.css";
import "../styles/interface.css";
import "../styles/catalog.css";
export const metadata: Metadata = {
  title: "Bid 3D · Subastas en tiempo real",
  description:
    "Explora modelos 3D, participa en subastas y consulta tus adjudicaciones.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
