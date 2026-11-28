// One event bus shared by the whole app.

import { EventEmitter } from 'node:events';

class AppEventEmitter extends EventEmitter {}

export const appEvents = new AppEventEmitter();
