// Every 10 seconds, builds a reading and checks reminders.

import { appEvents } from './AppEventEmitter.js';
import { EVENTS, TIMER_INTERVAL_MS, MS_PER_MINUTE } from '../config/constants.js';
import { isSameDay } from '../utils/dateUtils.js';
import { agendaService } from '../services/AgendaService.js';

// A reminder alerts only once.
const notifiedIds = new Set();
let timerId = null;

export function createReading(items, now) {
  let itemsToday = 0;
  let remindersDue = 0;
  let nextItem = null;
  for (const item of items) {
    if (isSameDay(item.date, now)) {
      itemsToday++;
    }
    if (item.isDue(now)) {
      remindersDue++;
    }
    if (nextItem === null && item.date > now) {
      nextItem = item;
    }
  }
  return {
    time: now.toISOString(),
    totalItems: items.length,
    itemsToday,
    nextItemTitle: nextItem === null ? 'None' : nextItem.title,
    minutesToNextItem: nextItem === null ? null : Math.round((nextItem.date - now) / MS_PER_MINUTE),
    remindersDue,
  };
}

function checkReminders(items, now) {
  for (const item of items) {
    if (item.isDue(now) && !notifiedIds.has(item.id)) {
      notifiedIds.add(item.id);
      appEvents.emit(EVENTS.REMINDER_DUE, item.toJSON());
    }
  }
}

function tick() {
  try {
    const now = new Date();
    const items = agendaService.getAll();
    appEvents.emit(EVENTS.TIMER_TICK, createReading(items, now));
    checkReminders(items, now);
  } catch (error) {
    appEvents.emit(EVENTS.APP_ERROR, { message: error.message, source: 'reminderTimer' });
  }
}

// An edited or deleted reminder can alert again.
function forgetItem(item) {
  notifiedIds.delete(item.id);
}

export function startReminderTimer() {
  if (timerId !== null) {
    return;
  }
  appEvents.on(EVENTS.ITEM_UPDATED, forgetItem);
  appEvents.on(EVENTS.ITEM_DELETED, forgetItem);
  tick();
  timerId = setInterval(tick, TIMER_INTERVAL_MS);
  console.log(`Reminder timer started (every ${TIMER_INTERVAL_MS / 1000} s).`);
}

export function stopReminderTimer() {
  clearInterval(timerId);
  timerId = null;
  appEvents.off(EVENTS.ITEM_UPDATED, forgetItem);
  appEvents.off(EVENTS.ITEM_DELETED, forgetItem);
  console.log('Reminder timer stopped.');
}
