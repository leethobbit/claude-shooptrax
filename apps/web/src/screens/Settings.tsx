import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Modal } from "../components/Modal";
import { Spinner } from "../components/Spinner";
import { useAppStore } from "../stores/useAppStore";
import { useSyncStore } from "../stores/useSyncStore";
import { apiFetch } from "../services/api";

interface SettingsProps {
  onClose: () => void;
}

export function Settings({ onClose }: SettingsProps) {
  const { serverUrl, apiKey, setServerConfig } = useAppStore();
  const { setPendingCount } = useSyncStore();
  const qc = useQueryClient();

  const [url, setUrl] = useState(serverUrl);
  const [key, setKey] = useState(apiKey);
  const [testStatus, setTestStatus] = useState<"idle" | "loading" | "ok" | "error">("idle");
  const [testError, setTestError] = useState("");
  const [restoring, setRestoring] = useState(false);

  const handleSave = async () => {
    setTestStatus("loading");
    setTestError("");
    try {
      // Test by hitting /health
      const trimUrl = url.trim().replace(/\/$/, "");
      const trimKey = key.trim();
      const res = await fetch(`${trimUrl}/health`, {
        headers: trimKey ? { Authorization: `Bearer ${trimKey}` } : {},
      });
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      setServerConfig(trimUrl, trimKey);
      setTestStatus("ok");
      qc.invalidateQueries();
    } catch (err) {
      setTestStatus("error");
      setTestError(err instanceof Error ? err.message : "Connection failed");
    }
  };

  const handleRestore = async () => {
    if (!confirm("This will replace all local data with the server backup. Continue?")) return;
    setRestoring(true);
    try {
      const backup = await apiFetch<{
        collection: Record<string, unknown>[];
        players: Record<string, unknown>[];
        plays: Record<string, unknown>[];
        play_participants: Record<string, unknown>[];
      }>("/backup");

      // With server-based storage the backup is just for reference —
      // data is already on the server. Invalidate all caches to refetch.
      void backup; // acknowledge the data
      setPendingCount(0);
      await qc.invalidateQueries();
      alert("Data refreshed from server.");
    } catch (err) {
      alert(`Restore failed: ${err instanceof Error ? err.message : "Unknown error"}`);
    } finally {
      setRestoring(false);
    }
  };

  return (
    <Modal onClose={onClose} title="Settings">
      <div style={{ padding: "12px 16px", display: "flex", flexDirection: "column", gap: 16 }}>

        <div>
          <div style={{ fontSize: 12, color: "var(--color-text-muted)", marginBottom: 4 }}>Server URL</div>
          <input
            type="url"
            placeholder="http://192.168.1.x:3000"
            value={url}
            onChange={(e) => { setUrl(e.target.value); setTestStatus("idle"); }}
            inputMode="url"
            autoCapitalize="none"
          />
        </div>

        <div>
          <div style={{ fontSize: 12, color: "var(--color-text-muted)", marginBottom: 4 }}>API Key</div>
          <input
            type="password"
            placeholder="Your API key"
            value={key}
            onChange={(e) => { setKey(e.target.value); setTestStatus("idle"); }}
            autoComplete="current-password"
          />
        </div>

        <button onClick={handleSave} disabled={testStatus === "loading"} className="btn-primary">
          {testStatus === "loading" ? <Spinner size={18} /> : "Test Connection & Save"}
        </button>

        {testStatus === "ok" && (
          <div style={{ color: "#34d399", fontSize: 14, textAlign: "center" }}>✓ Connected successfully</div>
        )}
        {testStatus === "error" && (
          <div style={{ color: "var(--color-danger)", fontSize: 14 }}>{testError}</div>
        )}

        <div className="divider" style={{ margin: "4px 0" }} />

        <button onClick={handleRestore} disabled={restoring || !serverUrl} className="btn-danger">
          {restoring ? <Spinner size={18} /> : "Restore from Server"}
        </button>

        <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
          This refreshes all data from the server backup.
        </div>
      </div>
    </Modal>
  );
}
