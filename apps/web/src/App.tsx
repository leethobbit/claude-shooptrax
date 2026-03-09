import { useState, useEffect } from "react";
import { TabBar, type TabId } from "./components/TabBar";
import { Dashboard } from "./screens/Dashboard";
import { Collection } from "./screens/Collection";
import { Discover } from "./screens/Discover";
import { Stats } from "./screens/Stats";
import { GameDetail } from "./screens/GameDetail";
import { LogPlay } from "./screens/LogPlay";
import { Settings } from "./screens/Settings";
import { useAppStore } from "./stores/useAppStore";

type Modal =
  | { type: "game"; bggId: string; title: string }
  | { type: "logPlay"; gameId: string; gameTitle: string }
  | { type: "settings" };

export default function App() {
  const [tab, setTab] = useState<TabId>("dashboard");
  const [modal, setModal] = useState<Modal | null>(null);
  const { serverUrl } = useAppStore();

  // Auto-open settings on first load when server isn't configured yet
  useEffect(() => {
    if (!serverUrl) {
      setModal({ type: "settings" });
    }
    // Only runs once on mount — intentionally not re-running when serverUrl changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openGame = (bggId: string, title: string) =>
    setModal({ type: "game", bggId, title });

  const openLogPlay = (gameId: string, gameTitle: string) =>
    setModal({ type: "logPlay", gameId, gameTitle });

  const closeModal = () => setModal(null);

  return (
    <>
      {tab === "dashboard" && (
        <Dashboard onOpenGame={openGame} onOpenSettings={() => setModal({ type: "settings" })} />
      )}
      {tab === "collection" && <Collection onOpenGame={openGame} />}
      {tab === "discover" && <Discover onOpenGame={openGame} />}
      {tab === "stats" && <Stats />}

      <TabBar active={tab} onChange={setTab} />

      {modal?.type === "game" && (
        <GameDetail
          bggId={modal.bggId}
          title={modal.title}
          onClose={closeModal}
          onLogPlay={(gameId, gameTitle) => {
            closeModal();
            setTimeout(() => openLogPlay(gameId, gameTitle), 50);
          }}
        />
      )}

      {modal?.type === "logPlay" && (
        <LogPlay
          gameId={modal.gameId}
          gameTitle={modal.gameTitle}
          onClose={closeModal}
        />
      )}

      {modal?.type === "settings" && <Settings onClose={closeModal} />}
    </>
  );
}
