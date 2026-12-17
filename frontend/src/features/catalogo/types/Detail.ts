import type { Bien } from "../../catalogo";

export interface DetailProps {
  detail: Bien | null;
  navigate: (next: string) => void;
}
