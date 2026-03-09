import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "./styles/global.css";
import App from "./App";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { flushSyncQueue, refreshPendingCount } from "./services/sync";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 30_000,
    },
  },
});

function Root() {
  useEffect(() => {
    // Hydrate pending count from IndexedDB on mount
    void refreshPendingCount();

    // Flush on network reconnect
    const onOnline = () => { void flushSyncQueue(); };
    window.addEventListener("online", onOnline);

    // Flush when tab becomes visible again
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void flushSyncQueue();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return <App />;
}

const container = document.getElementById("root")!;
createRoot(container).render(
  <StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <Root />
      </QueryClientProvider>
    </ErrorBoundary>
  </StrictMode>
);
