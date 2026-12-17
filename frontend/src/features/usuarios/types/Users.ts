import type { Dispatch, SetStateAction } from "react";

import type { Usuario } from "../../usuarios";

export interface UsersProps {
  load: () => Promise<void>;
  users: Usuario[];
  run: (fn: () => Promise<void>) => Promise<void>;
  token: string | null;
  setNotice: Dispatch<SetStateAction<string>>;
  busy: boolean;
}
