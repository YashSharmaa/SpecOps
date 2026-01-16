export interface UserPresence {
  userId: string;
  userName: string;
  userColor: string;
  cursor?: {
    line: number;
    ch: number;
  };
}

/**
 * Manages user presence and awareness for collaborative sessions
 */
export class PresenceManager {
  private documentSessions: Map<string, Map<string, UserPresence>> = new Map();
  private userColors: Map<string, string> = new Map();

  /**
   * Generate a consistent color for a user
   */
  private getUserColor(userId: string): string {
    if (this.userColors.has(userId)) {
      return this.userColors.get(userId)!;
    }

    // Generate color from user ID hash
    let hash = 0;
    for (let i = 0; i < userId.length; i++) {
      hash = userId.charCodeAt(i) + ((hash << 5) - hash);
    }

    const colors = [
      '#FF6B6B', // Red
      '#4ECDC4', // Teal
      '#45B7D1', // Blue
      '#FFA07A', // Orange
      '#98D8C8', // Green
      '#F7DC6F', // Yellow
      '#BB8FCE', // Purple
      '#85C1E2', // Light Blue
      '#F8B739', // Gold
      '#52B788', // Forest Green
    ];

    const color = colors[Math.abs(hash) % colors.length];
    this.userColors.set(userId, color);
    return color;
  }

  /**
   * Add user to document session
   */
  addUser(documentId: string, userId: string, userName: string): UserPresence {
    if (!this.documentSessions.has(documentId)) {
      this.documentSessions.set(documentId, new Map());
    }

    const session = this.documentSessions.get(documentId)!;
    const presence: UserPresence = {
      userId,
      userName,
      userColor: this.getUserColor(userId),
    };

    session.set(userId, presence);
    console.log(`User ${userId} joined document ${documentId}`);

    return presence;
  }

  /**
   * Remove user from document session
   */
  removeUser(documentId: string, userId: string): void {
    const session = this.documentSessions.get(documentId);
    if (session) {
      session.delete(userId);
      console.log(`User ${userId} left document ${documentId}`);

      // Cleanup empty sessions
      if (session.size === 0) {
        this.documentSessions.delete(documentId);
        console.log(`No more users in document ${documentId}, cleaned up session`);
      }
    }
  }

  /**
   * Update user's cursor position
   */
  updateCursor(
    documentId: string,
    userId: string,
    cursor: { line: number; ch: number }
  ): void {
    const session = this.documentSessions.get(documentId);
    if (session) {
      const presence = session.get(userId);
      if (presence) {
        presence.cursor = cursor;
      }
    }
  }

  /**
   * Get all users in a document session
   */
  getDocumentUsers(documentId: string): UserPresence[] {
    const session = this.documentSessions.get(documentId);
    if (!session) return [];
    return Array.from(session.values());
  }

  /**
   * Get total user count for a document
   */
  getDocumentUserCount(documentId: string): number {
    const session = this.documentSessions.get(documentId);
    return session ? session.size : 0;
  }

  /**
   * Get all active sessions
   */
  getAllSessions(): Map<string, Map<string, UserPresence>> {
    return this.documentSessions;
  }

  /**
   * Get statistics
   */
  getStats() {
    const sessions = Array.from(this.documentSessions.entries()).map(([docId, users]) => ({
      documentId: docId,
      userCount: users.size,
      users: Array.from(users.values()).map(u => ({
        userId: u.userId,
        userName: u.userName,
      })),
    }));

    return {
      totalSessions: this.documentSessions.size,
      totalUsers: sessions.reduce((sum, s) => sum + s.userCount, 0),
      sessions,
    };
  }
}

// Singleton instance
export const presenceManager = new PresenceManager();
