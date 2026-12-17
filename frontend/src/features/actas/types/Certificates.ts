import type { Acta } from "../../actas";

export interface CertificatesProps {
  actas: Acta[];
  busy: boolean;
  download: (id: string) => Promise<void>;
}
