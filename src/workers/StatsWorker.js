// Counts the stats in a separate thread.

import { parentPort, workerData } from 'node:worker_threads';
import { ITEM_TYPES } from '../config/constants.js';
import { isSameDay } from '../utils/dateUtils.js';

const DAYS_TO_SHOW = 7;
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function countByType(items, type) {
  let count = 0;
  for (const item of items) {
    if (item.type === type) {
      count++;
    }
  }
  return count;
}

function countOnDay(items, day) {
  let count = 0;
  for (const item of items) {
    if (isSameDay(new Date(item.date), day)) {
      count++;
    }
  }
  return count;
}

function buildNextDays(items) {
  const today = new Date();
  const nextDays = [];
  for (let i = 0; i < DAYS_TO_SHOW; i++) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    const label = `${DAY_NAMES[day.getDay()]} ${day.getDate()}`;
    nextDays.push({ label, count: countOnDay(items, day) });
  }
  return nextDays;
}

parentPort.postMessage({
  activities: countByType(workerData, ITEM_TYPES.ACTIVITY),
  reminders: countByType(workerData, ITEM_TYPES.REMINDER),
  nextDays: buildNextDays(workerData),
});
