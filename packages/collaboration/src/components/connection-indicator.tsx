'use client';

import { Wifi, WifiOff, RefreshCw, AlertCircle } from 'lucide-react';
import { ConnectionStatus } from '../hooks/use-connection-status';

interface ConnectionIndicatorProps {
  status: ConnectionStatus;
  isSynced: boolean;
  latency?: number | null;
}

export function ConnectionIndicator({ status, isSynced, latency }: ConnectionIndicatorProps) {
  const getStatusInfo = () => {
    switch (status) {
      case 'connected':
        return {
          icon: <Wifi className="h-4 w-4" />,
          text: isSynced ? 'Synced' : 'Syncing...',
          color: isSynced ? 'text-green-600' : 'text-yellow-600',
        };
      case 'connecting':
        return {
          icon: <RefreshCw className="h-4 w-4 animate-spin" />,
          text: 'Connecting...',
          color: 'text-gray-600',
        };
      case 'disconnected':
        return {
          icon: <WifiOff className="h-4 w-4" />,
          text: 'Disconnected',
          color: 'text-gray-400',
        };
      case 'error':
        return {
          icon: <AlertCircle className="h-4 w-4" />,
          text: 'Connection Error',
          color: 'text-red-600',
        };
      default:
        return {
          icon: <Wifi className="h-4 w-4" />,
          text: 'Unknown',
          color: 'text-gray-400',
        };
    }
  };

  const statusInfo = getStatusInfo();

  return (
    <div className={`flex items-center gap-2 text-sm ${statusInfo.color}`}>
      {statusInfo.icon}
      <span className="font-medium">{statusInfo.text}</span>
      {latency !== null && status === 'connected' && (
        <span className="text-xs text-gray-500">({latency}ms)</span>
      )}
    </div>
  );
}
