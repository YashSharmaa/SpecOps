// Library exports
export * from './lib/yjs-provider';

// Hooks
export * from './hooks/use-collaboration';
export * from './hooks/use-presence';
export * from './hooks/use-connection-status';

// Components
export * from './components/connection-indicator';
export * from './components/active-users';
export * from './components/cursor-overlay';

// Re-export Y.js and related types
export * as Y from 'yjs';
export type { WebsocketProvider } from 'y-websocket';
export type { Awareness } from 'y-protocols/awareness';
