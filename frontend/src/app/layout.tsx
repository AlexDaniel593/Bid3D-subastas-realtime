import type { Metadata } from "next";
import "../styles/globals.css";
import "../styles/interface.css";
import "../styles/catalog.css";
import { visualAssets } from "../lib/visual-assets";
export const metadata: Metadata = {
  title: "Bid3D · Descubre, puja y hazlo tuyo",
  description:
    "Explora modelos 3D, participa en subastas y consulta tus adjudicaciones.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="preconnect"
          href="https://cdn.jsdelivr.net"
          crossOrigin="anonymous"
        />
        <link rel="stylesheet" href={visualAssets.fonts} />
      </head>
      <body>{children}</body>
    </html>
  );
}
