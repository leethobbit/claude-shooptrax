import { useSyncStore } from "../stores/useSyncStore";

export type TabId = "dashboard" | "collection" | "discover" | "stats";

const TABS: Array<{ id: TabId; label: string; icon: string }> = [
  { id: "dashboard", label: "Home", icon: "⊞" },
  { id: "collection", label: "Collection", icon: "▤" },
  { id: "discover", label: "Discover", icon: "⊕" },
  { id: "stats", label: "Stats", icon: "≣" },
];

interface TabBarProps {
  active: TabId;
  onChange: (tab: TabId) => void;
}

export function TabBar({ active, onChange }: TabBarProps) {
  const { pendingCount } = useSyncStore();

  return (
    <nav
      style={{
        position: "fixed",
        bottom: 0,
        left: "50%",
        transform: "translateX(-50%)",
        width: "100%",
        maxWidth: 480,
        height: "calc(var(--tab-bar-height) + var(--safe-area-bottom))",
        paddingBottom: "var(--safe-area-bottom)",
        background: "var(--color-surface)",
        borderTop: "1px solid var(--color-border)",
        display: "flex",
        zIndex: 50,
      }}
    >
      {TABS.map((tab) => {
        const isActive = active === tab.id;
        const showDot = tab.id === "dashboard" && pendingCount > 0;
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 2,
              color: isActive ? "var(--color-primary-light)" : "var(--color-text-muted)",
              position: "relative",
              fontSize: 10,
              fontWeight: isActive ? 600 : 400,
              transition: "color 0.15s",
            }}
            aria-label={tab.label}
          >
            <span style={{ fontSize: 22, lineHeight: 1 }}>{tab.icon}</span>
            <span>{tab.label}</span>
            {showDot && (
              <span style={{
                position: "absolute",
                top: 6,
                right: "calc(50% - 14px)",
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: "var(--color-amber)",
              }} />
            )}
          </button>
        );
      })}
    </nav>
  );
}
