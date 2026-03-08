import { useAppStore } from "../stores/useAppStore";

function getConfig() {
  const { serverUrl, apiKey } = useAppStore.getState();
  return { serverUrl: serverUrl.replace(/\/$/, ""), apiKey };
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const { serverUrl, apiKey } = getConfig();

  // In dev with Vite proxy, serverUrl can be empty — use relative path
  const base = serverUrl || "";
  const url = `${base}${path}`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (apiKey) {
    headers["Authorization"] = `Bearer ${apiKey}`;
  }

  const res = await fetch(url, { ...options, headers });

  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`API ${res.status}: ${text}`);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}
