'use client';

import { useEffect, useState } from 'react';
import { WebsocketProvider } from 'y-websocket';
import { Awareness } from 'y-protocols/awareness';

export interface UserPresence {
  userId: string;
  name: string;
  color: string;
  cursor?: {
    line: number;
    ch: number;
  };
}

/**
 * Hook to track user presence in a collaborative session
 */
export function usePresence(provider: WebsocketProvider | null): {
  users: UserPresence[];
  awareness: Awareness | null;
  updateCursor: (cursor: { line: number; ch: number }) => void;
} {
  const [users, setUsers] = useState<UserPresence[]>([]);
  const [awareness, setAwareness] = useState<Awareness | null>(null);

  useEffect(() => {
    if (!provider) {
      setUsers([]);
      setAwareness(null);
      return;
    }

    const awarenessInstance = provider.awareness;
    setAwareness(awarenessInstance);

    // Update users list when awareness changes
    const updateUsers = () => {
      const states = Array.from(awarenessInstance.getStates().entries());
      const presenceUsers: UserPresence[] = states
        .filter(([clientId]) => clientId !== awarenessInstance.clientID)
        .map(([clientId, state]) => ({
          userId: state.user?.userId || `client-${clientId}`,
          name: state.user?.name || 'Unknown User',
          color: state.user?.color || '#999999',
          cursor: state.cursor,
        }));

      // Deduplicate by userId (same user may have multiple client connections)
      const uniqueUsers = presenceUsers.reduce((acc, user) => {
        // Keep the first occurrence of each userId
        if (!acc.find(u => u.userId === user.userId)) {
          acc.push(user);
        }
        return acc;
      }, [] as UserPresence[]);

      setUsers(uniqueUsers);
    };

    // Listen to awareness changes
    awarenessInstance.on('change', updateUsers);

    // Initial update
    updateUsers();

    return () => {
      awarenessInstance.off('change', updateUsers);
    };
  }, [provider]);

  const updateCursor = (cursor: { line: number; ch: number }) => {
    if (awareness) {
      awareness.setLocalStateField('cursor', cursor);
    }
  };

  return { users, awareness, updateCursor };
}
