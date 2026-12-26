import { useCallback, useEffect, useRef } from 'react';
import {
  isKPIData,
  isSimulationStatus,
  useDashboardStore,
} from '../store/dashboardStore';

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws/simulation';
const RECONNECT_BASE_DELAY_MS = 3000;
const MAX_RECONNECT_DELAY_MS = 30000;
const MAX_RECONNECT_ATTEMPTS = 10;
const PING_INTERVAL_MS = 25000;

export const useWebSocket = () => {
  const ws = useRef<WebSocket | null>(null);
  const reconnectAttempts = useRef(0);
  const reconnectTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    setConnectionStatus,
    setSimulationStatus,
    setSimulationError,
    addKPIData,
  } = useDashboardStore();

  const connect = useCallback(function connectFn() {
    if (ws.current?.readyState === WebSocket.OPEN) {
      return;
    }

    setConnectionStatus('connecting');

    try {
      ws.current = new WebSocket(WS_URL);

      ws.current.onopen = () => {
        setConnectionStatus('connected');
        reconnectAttempts.current = 0;
      };

      ws.current.onmessage = (event) => {
        try {
          const message: unknown = JSON.parse(event.data);
          if (typeof message !== 'object' || message === null) {
            return;
          }

          const { type, data } = message as { type?: unknown; data?: unknown };
          if (typeof type !== 'string') {
            return;
          }

          switch (type) {
            case 'kpi_update':
              if (isKPIData(data)) {
                addKPIData(data);
              }
              break;

            case 'simulation_status': {
              if (typeof data !== 'object' || data === null) {
                break;
              }
              const statusData = data as { status?: unknown; message?: unknown };
              if (isSimulationStatus(statusData.status)) {
                setSimulationStatus(statusData.status);
                if (
                  statusData.status === 'error' &&
                  typeof statusData.message === 'string'
                ) {
                  setSimulationError(statusData.message);
                }
              }
              break;
            }

            case 'connection':
            case 'keepalive':
            case 'pong':
              break;
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      ws.current.onerror = () => {
        setConnectionStatus('error');
      };

      ws.current.onclose = () => {
        setConnectionStatus('disconnected');

        if (reconnectAttempts.current >= MAX_RECONNECT_ATTEMPTS) {
          setConnectionStatus('error');
          return;
        }

        reconnectAttempts.current += 1;
        const delay = Math.min(
          RECONNECT_BASE_DELAY_MS * 2 ** (reconnectAttempts.current - 1),
          MAX_RECONNECT_DELAY_MS,
        );

        reconnectTimeout.current = setTimeout(connectFn, delay);
      };
    } catch (error) {
      console.error('Error creating WebSocket:', error);
      setConnectionStatus('error');
    }
  }, [setConnectionStatus, setSimulationStatus, setSimulationError, addKPIData]);

  const disconnect = useCallback(() => {
    if (reconnectTimeout.current) {
      clearTimeout(reconnectTimeout.current);
      reconnectTimeout.current = null;
    }

    if (ws.current) {
      ws.current.onclose = null;
      ws.current.onerror = null;
      ws.current.close();
      ws.current = null;
    }

    setConnectionStatus('disconnected');
  }, [setConnectionStatus]);

  const sendMessage = useCallback((message: object) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify(message));
    }
  }, []);

  useEffect(() => {
    connect();
    return () => disconnect();
  }, [connect, disconnect]);

  useEffect(() => {
    const pingInterval = setInterval(() => {
      sendMessage({ type: 'ping', timestamp: new Date().toISOString() });
    }, PING_INTERVAL_MS);

    return () => clearInterval(pingInterval);
  }, [sendMessage]);

  return { connect, disconnect, sendMessage };
};
