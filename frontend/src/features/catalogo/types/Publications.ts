import type { Dispatch, SetStateAction } from "react";
import type { Bien } from "../../catalogo";

export interface PublicationsProps {
  setError: Dispatch<SetStateAction<string>>;
  run: (fn: () => Promise<void>) => Promise<void>;
  token: string | null;
  load: () => Promise<void>;
  setNotice: Dispatch<SetStateAction<string>>;
  busy: boolean;
  bienes: Bien[];
}
