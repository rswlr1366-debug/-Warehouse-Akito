export type ServerMessage = Record<string, unknown> & { type: string };
type Handler = (msg: ServerMessage) => void;

export class GameNetClient {
  private ws: WebSocket | null = null;
  private handlers = new Set<Handler>();
  private queue: string[] = [];
  private reconnectTimer: number | null = null;
  private closedManually = false;
  public playerId: string | null = null;
  public connected = false;
  public onStatusChange?: (connected: boolean) => void;

  connect(): void {
    this.closedManually = false;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      this.connected = true;
      this.onStatusChange?.(true);
      while (this.queue.length > 0 && ws.readyState === WebSocket.OPEN) {
        const next = this.queue.shift();
        if (next) ws.send(next);
      }
    };

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data)) as ServerMessage;
        if (msg.type === 'welcome' && typeof msg.playerId === 'string') {
          this.playerId = msg.playerId;
        }
        for (const h of this.handlers) h(msg);
      } catch {
        // Ignore malformed packets
      }
    };

    ws.onclose = () => {
      this.connected = false;
      this.onStatusChange?.(false);
      this.ws = null;
      if (!this.closedManually) {
        this.reconnectTimer = window.setTimeout(() => this.connect(), 1800);
      }
    };

    ws.onerror = () => {
      ws.close();
    };
  }

  disconnect(): void {
    this.closedManually = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.ws?.close();
    this.ws = null;
  }

  subscribe(handler: Handler): () => void {
    this.handlers.add(handler);
    return () => {
      this.handlers.delete(handler);
    };
  }

  send(msg: object): void {
    const raw = JSON.stringify(msg);
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(raw);
    } else {
      if (this.queue.length < 32) this.queue.push(raw);
    }
  }
}
