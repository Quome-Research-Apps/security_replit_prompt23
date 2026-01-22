import { useEffect, useRef, useCallback, useState } from "react";

export type WebSocketMessage = {
  type: "message" | "typing" | "online_status" | "conversation_update" | "member_added" | "member_removed";
  payload: any;
};

type WebSocketHandler = (message: WebSocketMessage) => void;

class WebSocketClient {
  private ws: WebSocket | null = null;
  private handlers: Set<WebSocketHandler> = new Set();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private isConnecting = false;
  private pendingMessages: string[] = [];

  connect() {
    if (this.ws?.readyState === WebSocket.OPEN || this.isConnecting) {
      return;
    }
    
    this.isConnecting = true;
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    this.ws = new WebSocket(`${protocol}//${window.location.host}/ws`);

    this.ws.onopen = () => {
      this.isConnecting = false;
      this.reconnectAttempts = 0;
      
      // Send any pending messages
      while (this.pendingMessages.length > 0) {
        const msg = this.pendingMessages.shift();
        if (msg) this.ws?.send(msg);
      }
    };

    this.ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data) as WebSocketMessage;
        this.handlers.forEach(handler => handler(message));
      } catch (e) {
        console.error("Failed to parse WebSocket message:", e);
      }
    };

    this.ws.onclose = () => {
      this.isConnecting = false;
      if (this.reconnectAttempts < this.maxReconnectAttempts) {
        this.reconnectAttempts++;
        setTimeout(() => this.connect(), this.reconnectDelay * this.reconnectAttempts);
      }
    };

    this.ws.onerror = (error) => {
      console.error("WebSocket error:", error);
    };
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  send(message: WebSocketMessage) {
    const data = JSON.stringify(message);
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(data);
    } else {
      this.pendingMessages.push(data);
      this.connect();
    }
  }

  subscribe(handler: WebSocketHandler) {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  }

  get isConnected() {
    return this.ws?.readyState === WebSocket.OPEN;
  }
}

export const wsClient = new WebSocketClient();

export function useWebSocket(handler?: WebSocketHandler) {
  const [isConnected, setIsConnected] = useState(false);
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    wsClient.connect();
    
    const checkConnection = setInterval(() => {
      setIsConnected(wsClient.isConnected);
    }, 1000);

    const unsubscribe = handler ? wsClient.subscribe((msg) => handlerRef.current?.(msg)) : undefined;

    return () => {
      clearInterval(checkConnection);
      unsubscribe?.();
    };
  }, []);

  const send = useCallback((message: WebSocketMessage) => {
    wsClient.send(message);
  }, []);

  return { send, isConnected };
}
