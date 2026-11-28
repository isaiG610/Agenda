// Watches database/schema.sql and says when it changes.

import { watch } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { appEvents } from './AppEventEmitter.js';
import { EVENTS } from '../config/constants.js';

// Built from this file's location, so it works from any folder.
const SCHEMA_FILE = fileURLToPath(new URL('../../database/schema.sql', import.meta.url));

let watcher = null;
// Editors often save twice in a row, so repeats within 500 ms are ignored.
let lastEventAt = 0;

// Only the schema file is watched, never the audit log, or logging would trigger the watcher again.
export function startFileWatcher() {
  if (watcher !== null) {
    return;
  }
  try {
    watcher = watch(SCHEMA_FILE, (eventType) => {
      const now = Date.now();
      if (now - lastEventAt < 500) {
        return;
      }
      lastEventAt = now;
      console.log(`[file watcher] database/schema.sql changed (${eventType}).`);
      appEvents.emit(EVENTS.FILE_CHANGED, { file: 'database/schema.sql', eventType });
    });
    watcher.on('error', (error) => {
      console.error(`[file watcher] ${error.message}`);
    });
  } catch (error) {
    // A missing schema file must not stop the server.
    console.error(`[file watcher] Could not watch database/schema.sql: ${error.message}`);
    watcher = null;
  }
}

export function stopFileWatcher() {
  if (watcher !== null) {
    watcher.close();
    watcher = null;
  }
}
