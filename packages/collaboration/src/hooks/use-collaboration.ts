'use client';

import { useEffect, useState, useRef } from 'react';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { useAuth } from '@clerk/nextjs';
import { createYjsProvider } from '../lib/yjs-provider';

export interface UseCollaborationOptions {
  documentId: string;
  onConnect?: () => void;
  onDisconnect?: () => void;
  onSynced?: () => void;
  onError?: (error: Error) => void;
}

export interface CollaborationState {
  ydoc: Y.Doc | null;
  provider: WebsocketProvider | null;
  isConnected: boolean;
  isSynced: boolean;
  error: Error | null;
}

/**
 * Hook to manage Y.js collaboration for a document
 */
export function useCollaboration(options: UseCollaborationOptions): CollaborationState {
  const { getToken } = useAuth();
  const [state, setState] = useState<CollaborationState>({
    ydoc: null,
    provider: null,
    isConnected: false,
    isSynced: false,
    error: null,
  });

  const ydocRef = useRef<Y.Doc | null>(null);
  const providerRef = useRef<WebsocketProvider | null>(null);

  useEffect(() => {
    let mounted = true;

    async function initialize() {
      try {
        // Get Clerk token
        const token = await getToken();
        if (!token) {
          throw new Error('Not authenticated');
        }

        // Create Y.js provider
        const { ydoc, provider } = createYjsProvider({
          documentId: options.documentId,
          serverUrl: process.env.NEXT_PUBLIC_WS_SERVER_URL || 'ws://localhost:4444',
          token,
          onConnect: () => {
            if (mounted) {
              setState((prev) => ({ ...prev, isConnected: true, error: null }));
              options.onConnect?.();
            }
          },
          onDisconnect: () => {
            if (mounted) {
              setState((prev) => ({ ...prev, isConnected: false }));
              options.onDisconnect?.();
            }
          },
          onSynced: () => {
            if (mounted) {
              setState((prev) => ({ ...prev, isSynced: true }));
              options.onSynced?.();
            }
          },
          onError: (error) => {
            if (mounted) {
              setState((prev) => ({ ...prev, error }));
              options.onError?.(error);
            }
          },
        });

        ydocRef.current = ydoc;
        providerRef.current = provider;

        if (mounted) {
          setState((prev) => ({
            ...prev,
            ydoc,
            provider,
          }));
        }
      } catch (error) {
        console.error('Failed to initialize collaboration:', error);
        if (mounted) {
          setState((prev) => ({
            ...prev,
            error: error instanceof Error ? error : new Error('Unknown error'),
          }));
        }
      }
    }

    initialize();

    return () => {
      mounted = false;

      // Cleanup
      if (providerRef.current) {
        providerRef.current.destroy();
      }
      if (ydocRef.current) {
        ydocRef.current.destroy();
      }
    };
  }, [options.documentId]);

  return state;
}
