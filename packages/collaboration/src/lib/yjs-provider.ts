import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';

export interface YjsProviderConfig {
  documentId: string;
  serverUrl: string;
  token: string;
  onConnect?: () => void;
  onDisconnect?: () => void;
  onSynced?: () => void;
  onError?: (error: Error) => void;
}

/**
 * Create a Y.js WebSocket provider
 */
export function createYjsProvider(config: YjsProviderConfig): {
  ydoc: Y.Doc;
  provider: WebsocketProvider;
} {
  // Create Y.Doc
  const ydoc = new Y.Doc();

  // Create WebSocket provider
  // Use empty string for roomname to avoid path segments
  // Pass documentId and token as query params
  const provider = new WebsocketProvider(
    config.serverUrl,
    '', // Empty roomname - we use query params instead
    ydoc,
    {
      params: {
        documentId: config.documentId,
        token: config.token,
      },
      connect: true,
      maxBackoffTime: 5000,
      WebSocketPolyfill: WebSocket,
    }
  );

  // Set up event listeners
  if (config.onConnect) {
    provider.on('status', ({ status }: { status: string }) => {
      if (status === 'connected' && config.onConnect) {
        config.onConnect();
      }
    });
  }

  if (config.onDisconnect) {
    provider.on('status', ({ status }: { status: string }) => {
      if (status === 'disconnected' && config.onDisconnect) {
        config.onDisconnect();
      }
    });
  }

  if (config.onSynced) {
    provider.on('synced', (synced: boolean) => {
      if (synced && config.onSynced) {
        config.onSynced();
      }
    });
  }

  if (config.onError) {
    provider.on('connection-error', (error: Error) => {
      if (config.onError) {
        config.onError(error);
      }
    });
  }

  return { ydoc, provider };
}

/**
 * Get text content from Y.js document
 */
export function getYjsText(ydoc: Y.Doc, field = 'content'): Y.Text {
  return ydoc.getText(field);
}

/**
 * Get XML fragment from Y.js document (for rich text)
 */
export function getYjsXmlFragment(ydoc: Y.Doc, field = 'fragment'): Y.XmlFragment {
  return ydoc.getXmlFragment(field);
}

/**
 * Get map from Y.js document (for structured data)
 */
export function getYjsMap(ydoc: Y.Doc, field = 'data'): Y.Map<any> {
  return ydoc.getMap(field);
}

/**
 * Get array from Y.js document
 */
export function getYjsArray(ydoc: Y.Doc, field = 'items'): Y.Array<any> {
  return ydoc.getArray(field);
}
