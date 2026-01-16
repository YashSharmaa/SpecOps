'use client';

import { UserPresence } from '../hooks/use-presence';

interface CursorOverlayProps {
  users: UserPresence[];
}

export function CursorOverlay({ users }: CursorOverlayProps) {
  return (
    <>
      {users.map((user) => {
        if (!user.cursor) return null;

        return (
          <div
            key={user.userId}
            className="absolute pointer-events-none"
            style={{
              top: `${user.cursor.line * 20}px`, // Approximate line height
              left: `${user.cursor.ch * 8}px`, // Approximate character width
            }}
          >
            {/* Cursor caret */}
            <div
              className="w-0.5 h-5 absolute"
              style={{ backgroundColor: user.color }}
            />
            {/* User label */}
            <div
              className="absolute top-0 left-1 px-2 py-1 rounded text-xs text-white whitespace-nowrap shadow-lg"
              style={{ backgroundColor: user.color }}
            >
              {user.name}
            </div>
          </div>
        );
      })}
    </>
  );
}
