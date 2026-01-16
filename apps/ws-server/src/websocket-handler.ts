import { WebSocket } from 'ws';
// @ts-ignore - y-protocols has no type definitions
import * as syncProtocol from 'y-protocols/sync';
// @ts-ignore - y-protocols has no type definitions
import * as awarenessProtocol from 'y-protocols/awareness';
import * as encoding from 'lib0/encoding';
import * as decoding from 'lib0/decoding';
import { documentManager } from './document-manager';
import { presenceManager } from './presence';

const wsReadyStateConnecting = 0;
const wsReadyStateOpen = 1;

// Message types
const messageSync = 0;
const messageAwareness = 1;

/**
 * Setup Y.js WebSocket connection for a document
 */
export async function setupWSConnection(
  conn: WebSocket,
  documentId: string,
  userId: string,
  userName: string
): Promise<void> {
  conn.binaryType = 'arraybuffer';

  // Get or create Y.Doc
  const ydoc = await documentManager.getDocument(documentId);

  // Increment connection count
  documentManager.addConnection(documentId);

  // Add user to presence
  const presence = presenceManager.addUser(documentId, userId, userName);

  // Create awareness instance
  const awareness = new awarenessProtocol.Awareness(ydoc);
  awareness.setLocalState({
    user: {
      userId: presence.userId,
      name: presence.userName,
      color: presence.userColor,
    },
  });

  // Send sync step 1
  const encoder = encoding.createEncoder();
  encoding.writeVarUint(encoder, messageSync);
  syncProtocol.writeSyncStep1(encoder, ydoc);
  send(conn, encoding.toUint8Array(encoder));

  // Send awareness states
  const awarenessStates = awareness.getStates();
  if (awarenessStates.size > 0) {
    const encoder = encoding.createEncoder();
    encoding.writeVarUint(encoder, messageAwareness);
    encoding.writeVarUint8Array(
      encoder,
      awarenessProtocol.encodeAwarenessUpdate(awareness, Array.from(awarenessStates.keys()))
    );
    send(conn, encoding.toUint8Array(encoder));
  }

  // Handle incoming messages
  const messageListener = (message: ArrayBuffer) => {
    const encoder = encoding.createEncoder();
    const decoder = decoding.createDecoder(new Uint8Array(message));
    const messageType = decoding.readVarUint(decoder);

    switch (messageType) {
      case messageSync:
        encoding.writeVarUint(encoder, messageSync);
        syncProtocol.readSyncMessage(decoder, encoder, ydoc, conn);

        if (encoding.length(encoder) > 1) {
          send(conn, encoding.toUint8Array(encoder));
        }
        break;

      case messageAwareness:
        awarenessProtocol.applyAwarenessUpdate(
          awareness,
          decoding.readVarUint8Array(decoder),
          conn
        );
        break;

      default:
        console.error('Unknown message type:', messageType);
    }
  };

  // Handle Y.Doc updates
  const updateHandler = (update: Uint8Array, _origin: any) => {
    if (_origin !== conn) {
      const encoder = encoding.createEncoder();
      encoding.writeVarUint(encoder, messageSync);
      syncProtocol.writeUpdate(encoder, update);
      send(conn, encoding.toUint8Array(encoder));
    }
  };

  // Handle awareness updates
  const awarenessChangeHandler = (
    {
      added,
      updated,
      removed,
    }: {
      added: number[];
      updated: number[];
      removed: number[];
    },
    _origin: any
  ) => {
    const changedClients = added.concat(updated).concat(removed);
    const encoder = encoding.createEncoder();
    encoding.writeVarUint(encoder, messageAwareness);
    encoding.writeVarUint8Array(
      encoder,
      awarenessProtocol.encodeAwarenessUpdate(awareness, changedClients)
    );
    send(conn, encoding.toUint8Array(encoder));
  };

  // Register event listeners
  ydoc.on('update', updateHandler);
  awareness.on('change', awarenessChangeHandler);

  // Handle connection close
  conn.on('close', async () => {
    ydoc.off('update', updateHandler);
    awareness.off('change', awarenessChangeHandler);
    awareness.destroy();

    // Remove user from presence
    presenceManager.removeUser(documentId, userId);

    // Decrement connection count
    await documentManager.removeConnection(documentId);
  });

  // Handle incoming messages
  conn.on('message', (message: ArrayBuffer) => {
    try {
      messageListener(message);
    } catch (error) {
      console.error('Error handling message:', error);
    }
  });

  // Handle errors
  conn.on('error', (error) => {
    console.error(`WebSocket error for document ${documentId}:`, error);
  });
}

/**
 * Send message to WebSocket connection
 */
function send(conn: WebSocket, message: Uint8Array): void {
  if (
    conn.readyState !== wsReadyStateConnecting &&
    conn.readyState !== wsReadyStateOpen
  ) {
    return;
  }

  try {
    conn.send(message, (error) => {
      if (error) {
        console.error('Error sending message:', error);
      }
    });
  } catch (error) {
    console.error('Error in send:', error);
  }
}
