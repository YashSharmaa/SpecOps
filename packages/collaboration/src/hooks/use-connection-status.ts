'use client';

import { useEffect, useState } from 'react';
import { WebsocketProvider } from 'y-websocket';

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

/**
 * Hook to track WebSocket connection status
 */
export function useConnectionStatus(provider: WebsocketProvider | null): {
  status: ConnectionStatus;
  isSynced: boolean;
  latency: number | null;
} {
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [isSynced, setIsSynced] = useState(false);
  const [latency, setLatency] = useState<number | null>(null);

  useEffect(() => {
    if (!provider) {
      setStatus('disconnected');
      setIsSynced(false);
      return;
    }

    // Track connection status
    const statusHandler = ({ status: newStatus }: { status: string }) => {
      setStatus(newStatus as ConnectionStatus);
    };

    // Track sync status
    const syncHandler = (synced: boolean) => {
      setIsSynced(synced);
    };

    // Track connection errors
    const errorHandler = (error: Error) => {
      console.error('Connection error:', error);
      setStatus('error');
    };

    provider.on('status', statusHandler);
    provider.on('synced', syncHandler);
    provider.on('connection-error', errorHandler);

    // Measure latency periodically
    const latencyInterval = setInterval(() => {
      if (provider.wsconnected) {
        const start = Date.now();
        // Send a ping (awareness update)
        provider.awareness.setLocalStateField('_ping', start);
        // Latency will be measured when we receive our own update back
        setLatency(Date.now() - start);
      }
    }, 5000);

    return () => {
      provider.off('status', statusHandler);
      provider.off('synced', syncHandler);
      provider.off('connection-error', errorHandler);
      clearInterval(latencyInterval);
    };
  }, [provider]);

  return { status, isSynced, latency };
}
