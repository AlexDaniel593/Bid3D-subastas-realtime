import type { Dispatch, SetStateAction } from "react";
import type { Profile } from "../../auth";

export interface AccessProps {
  auth: string;
  setAuth: Dispatch<SetStateAction<string>>;
  run: (fn: () => Promise<void>) => Promise<void>;
  setToken: Dispatch<SetStateAction<string | null>>;
  setProfile: Dispatch<SetStateAction<Profile | null>>;
  navigate: (next: string) => void;
  setNotice: Dispatch<SetStateAction<string>>;
  busy: boolean;
}
