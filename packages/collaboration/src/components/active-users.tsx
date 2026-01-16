'use client';

import { UserPresence } from '../hooks/use-presence';

interface ActiveUsersProps {
  users: UserPresence[];
  maxDisplay?: number;
}

export function ActiveUsers({ users, maxDisplay = 5 }: ActiveUsersProps) {
  const displayUsers = users.slice(0, maxDisplay);
  const remainingCount = users.length - displayUsers.length;

  if (users.length === 0) {
    return null;
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-gray-600 mr-1">Collaborating:</span>
      <div className="flex -space-x-2">
        {displayUsers.map((user) => (
          <div
            key={user.userId}
            className="relative"
            title={user.name}
            style={{
              borderColor: user.color,
            }}
          >
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-medium border-2 bg-gradient-to-br"
              style={{
                backgroundColor: user.color,
                borderColor: 'white',
              }}
            >
              {user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)}
            </div>
            {/* Online indicator */}
            <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-white" />
          </div>
        ))}
        {remainingCount > 0 && (
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium border-2 border-white bg-gray-200 text-gray-600"
            title={`${remainingCount} more`}
          >
            +{remainingCount}
          </div>
        )}
      </div>
    </div>
  );
}
