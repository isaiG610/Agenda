// Prints a console alert when a reminder is due.

import { appEvents } from '../AppEventEmitter.js';
import { EVENTS, MS_PER_MINUTE } from '../../config/constants.js';

export function registerAlertListener() {
  appEvents.on(EVENTS.REMINDER_DUE, (reminder) => {
    const msLeft = new Date(reminder.date).getTime() - Date.now();
    const minutesLeft = Math.max(0, Math.round(msLeft / MS_PER_MINUTE));
    console.log(`[ALERT] Reminder "${reminder.title}" starts in ${minutesLeft} min.`);
  });
}
