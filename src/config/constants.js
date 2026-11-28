// Shared names and numbers used all over the app.

export const EVENTS = Object.freeze({
  SERVER_READY: 'server:ready',
  ITEM_CREATED: 'item:created',
  ITEM_UPDATED: 'item:updated',
  ITEM_DELETED: 'item:deleted',
  TIMER_TICK: 'timer:tick',
  REMINDER_DUE: 'reminder:due',
  STATS_READY: 'stats:ready',
  APP_ERROR: 'app:error',
  APP_SHUTDOWN: 'app:shutdown',
  FILE_CHANGED: 'file:changed',
});

export const ITEM_TYPES = Object.freeze({ ACTIVITY: 'activity', REMINDER: 'reminder' });

export const TIMER_INTERVAL_MS = 10000;
export const RECENT_ACTIVITY_LIMIT = 10;
export const MS_PER_MINUTE = 60000;
