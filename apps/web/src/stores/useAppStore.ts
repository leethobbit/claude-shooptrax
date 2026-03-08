import { create } from "zustand";
import { persist } from "zustand/middleware";
import { v4 as uuidv4 } from "uuid";

interface AppStore {
  serverUrl: string;
  apiKey: string;
  clientId: string;
  setServerConfig: (url: string, key: string) => void;
}

export const useAppStore = create<AppStore>()(
  persist(
    (set) => ({
      serverUrl: "",
      apiKey: "",
      clientId: uuidv4(),
      setServerConfig: (url, key) =>
        set({ serverUrl: url.trim(), apiKey: key.trim() }),
    }),
    {
      name: "shooptrax-app-config",
    }
  )
);
