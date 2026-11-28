// Writes events to logs/audit.log and keeps recent activity.

import { fileURLToPath } from 'node:url';
import { appEvents } from '../AppEventEmitter.js';
import { EVENTS, RECENT_ACTIVITY_LIMIT } from '../../config/constants.js';
import { Queue, Stack } from '../../collections/DataStructures.js';
import { appendLine } from '../../utils/FileManager.js';

// Built from this file's location, so it works from any folder.
const LOG_FILE = fileURLToPath(new URL('../../../logs/audit.log', import.meta.url));

const pendingLines = new Queue();
const recentActivity = new Stack(RECENT_ACTIVITY_LIMIT);
let writing = null;

async function writeQueuedLines() {
  try {
    while (!pendingLines.isEmpty()) {
      await appendLine(LOG_FILE, pendingLines.dequeue());
    }
  } catch (error) {
    console.error(`Audit log error: ${error.message}`);
  } finally {
    writing = null;
  }
}

function processQueue() {
  if (writing === null) {
    writing = writeQueuedLines();
  }
}

export async function flushAuditLog() {
  if (writing !== null) {
    await writing;
  }
}

function recordEvent(eventName, message, data) {
  const time = new Date().toISOString();
  pendingLines.enqueue(JSON.stringify({ time, event: eventName, message, data }));
  recentActivity.push({ time, event: eventName, message });
  processQueue();
}

function handleItemCreated(item) {
  recordEvent(EVENTS.ITEM_CREATED, `Created ${item.type} "${item.title}"`, item);
}

function handleItemUpdated(item) {
  recordEvent(EVENTS.ITEM_UPDATED, `Updated ${item.type} "${item.title}"`, item);
}

function handleItemDeleted(item) {
  recordEvent(EVENTS.ITEM_DELETED, `Deleted ${item.type} "${item.title}"`, item);
}

export function getRecentActivity() {
  return recentActivity.toArray();
}

export function registerAuditListener() {
  appEvents.on(EVENTS.ITEM_CREATED, handleItemCreated);
  appEvents.on(EVENTS.ITEM_UPDATED, handleItemUpdated);
  appEvents.on(EVENTS.ITEM_DELETED, handleItemDeleted);

  appEvents.on(EVENTS.SERVER_READY, (info) => {
    recordEvent(EVENTS.SERVER_READY, `Server ready on port ${info.port}`, info);
  });
  appEvents.on(EVENTS.REMINDER_DUE, (reminder) => {
    recordEvent(EVENTS.REMINDER_DUE, `Reminder due: "${reminder.title}"`, reminder);
  });
  appEvents.on(EVENTS.APP_ERROR, (errorInfo) => {
    recordEvent(EVENTS.APP_ERROR, `Error: ${errorInfo.message}`, errorInfo);
  });
  appEvents.on(EVENTS.APP_SHUTDOWN, (info) => {
    recordEvent(EVENTS.APP_SHUTDOWN, 'Server shutting down', info);
  });
  appEvents.on(EVENTS.FILE_CHANGED, (info) => {
    recordEvent(EVENTS.FILE_CHANGED, `Schema file changed: ${info.file}`, info);
  });
  // Timer ticks are not logged: one every 10 seconds would flood the file.
}
