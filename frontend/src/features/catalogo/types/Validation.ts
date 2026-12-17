import type { Dispatch, SetStateAction } from "react";
import type { Bien } from "../../catalogo";

export interface ValidationProps {
  bienes: Bien[];
  run: (fn: () => Promise<void>) => Promise<void>;
  token: string | null;
  load: () => Promise<void>;
  setNotice: Dispatch<SetStateAction<string>>;
  busy: boolean;
}
