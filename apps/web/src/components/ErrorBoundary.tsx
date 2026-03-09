import { Component, type ReactNode } from "react";

interface Props { children: ReactNode }
interface State { error: Error | null }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{
          padding: 32, color: "var(--color-text)",
          display: "flex", flexDirection: "column", gap: 16,
        }}>
          <div style={{ fontSize: 18, fontWeight: 700, color: "#fca5a5" }}>Something went wrong</div>
          <pre style={{
            fontSize: 12, color: "var(--color-text-muted)",
            background: "var(--color-surface)", borderRadius: 8,
            padding: 12, overflow: "auto", whiteSpace: "pre-wrap",
          }}>
            {this.state.error.message}
            {"\n"}
            {this.state.error.stack}
          </pre>
          <button
            className="btn-secondary"
            onClick={() => { this.setState({ error: null }); window.location.reload(); }}
          >
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
