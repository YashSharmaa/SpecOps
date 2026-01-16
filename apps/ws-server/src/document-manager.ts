import * as Y from 'yjs';
import { loadYDoc, persistYDoc } from './persistence';
import { config } from './config';

/**
 * Manages Y.Doc instances for all active documents
 * Handles caching, persistence, and garbage collection
 */
export class DocumentManager {
  private docs: Map<string, { ydoc: Y.Doc; connections: number; lastAccess: number }> = new Map();
  private persistenceTimers: Map<string, NodeJS.Timeout> = new Map();

  /**
   * Get or create a Y.Doc for a document
   */
  async getDocument(documentId: string): Promise<Y.Doc> {
    let docEntry = this.docs.get(documentId);

    if (!docEntry) {
      // Load from database
      const ydoc = await loadYDoc(documentId);

      // Configure garbage collection
      if (config.ydoc.gcEnabled) {
        ydoc.gc = true;
      }

      docEntry = {
        ydoc,
        connections: 0,
        lastAccess: Date.now(),
      };

      this.docs.set(documentId, docEntry);

      // Set up periodic persistence
      this.setupPersistence(documentId);

      console.log(`Loaded document ${documentId} into memory`);
    }

    docEntry.lastAccess = Date.now();
    return docEntry.ydoc;
  }

  /**
   * Increment connection count for a document
   */
  addConnection(documentId: string): void {
    const docEntry = this.docs.get(documentId);
    if (docEntry) {
      docEntry.connections++;
      console.log(`Document ${documentId} now has ${docEntry.connections} connections`);
    }
  }

  /**
   * Decrement connection count and cleanup if no connections remain
   */
  async removeConnection(documentId: string): Promise<void> {
    const docEntry = this.docs.get(documentId);
    if (!docEntry) return;

    docEntry.connections--;
    console.log(`Document ${documentId} now has ${docEntry.connections} connections`);

    if (docEntry.connections <= 0) {
      // No more connections, persist and cleanup after a delay
      setTimeout(async () => {
        const entry = this.docs.get(documentId);
        if (entry && entry.connections <= 0) {
          await this.cleanupDocument(documentId);
        }
      }, 60000); // Wait 1 minute before cleanup
    }
  }

  /**
   * Set up periodic persistence for a document
   */
  private setupPersistence(documentId: string): void {
    // Clear existing timer if any
    const existingTimer = this.persistenceTimers.get(documentId);
    if (existingTimer) {
      clearInterval(existingTimer);
    }

    // Set up new persistence timer
    const timer = setInterval(async () => {
      const docEntry = this.docs.get(documentId);
      if (docEntry) {
        try {
          await persistYDoc(documentId, docEntry.ydoc);
        } catch (error) {
          console.error(`Failed to persist document ${documentId}:`, error);
        }
      }
    }, config.ydoc.persistenceInterval);

    this.persistenceTimers.set(documentId, timer);
  }

  /**
   * Cleanup document from memory
   */
  private async cleanupDocument(documentId: string): Promise<void> {
    const docEntry = this.docs.get(documentId);
    if (!docEntry) return;

    try {
      // Final persistence
      await persistYDoc(documentId, docEntry.ydoc);

      // Clear persistence timer
      const timer = this.persistenceTimers.get(documentId);
      if (timer) {
        clearInterval(timer);
        this.persistenceTimers.delete(documentId);
      }

      // Destroy Y.Doc
      docEntry.ydoc.destroy();

      // Remove from cache
      this.docs.delete(documentId);

      console.log(`Cleaned up document ${documentId} from memory`);
    } catch (error) {
      console.error(`Error cleaning up document ${documentId}:`, error);
    }
  }

  /**
   * Persist all active documents (for graceful shutdown)
   */
  async persistAll(): Promise<void> {
    console.log(`Persisting ${this.docs.size} active documents...`);

    const promises = Array.from(this.docs.entries()).map(([documentId, { ydoc }]) =>
      persistYDoc(documentId, ydoc).catch((error) => {
        console.error(`Failed to persist document ${documentId}:`, error);
      })
    );

    await Promise.all(promises);
    console.log('All documents persisted');
  }

  /**
   * Get statistics about active documents
   */
  getStats() {
    const docs = Array.from(this.docs.entries()).map(([id, entry]) => ({
      id,
      connections: entry.connections,
      lastAccess: new Date(entry.lastAccess).toISOString(),
      size: entry.ydoc.store.clients.size,
    }));

    return {
      totalDocuments: this.docs.size,
      totalConnections: docs.reduce((sum, doc) => sum + doc.connections, 0),
      documents: docs,
    };
  }
}

// Singleton instance
export const documentManager = new DocumentManager();
