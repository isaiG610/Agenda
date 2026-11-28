// Sends events to open browser tabs over SSE.

import { appEvents } from '../AppEventEmitter.js';
import { EVENTS } from '../../config/constants.js';

const clients = new Set();

export function addClient(response) {
  clients.add(response);
}

export function removeClient(response) {
  clients.delete(response);
}

export function closeAllClients() {
  for (const client of clients) {
    client.end();
  }
  clients.clear();
}

function broadcast(eventName, data) {
  const message = `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const client of clients) {
    client.write(message);
  }
}

export function registerUiListener() {
  const eventsToForward = [
    EVENTS.ITEM_CREATED,
    EVENTS.ITEM_UPDATED,
    EVENTS.ITEM_DELETED,
    EVENTS.TIMER_TICK,
    EVENTS.REMINDER_DUE,
    EVENTS.STATS_READY,
  ];
  for (const eventName of eventsToForward) {
    appEvents.on(eventName, (data) => broadcast(eventName, data));
  }
}
