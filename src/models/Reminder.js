// An agenda item that alerts a few minutes before its time.

import { AgendaItem } from './AgendaItem.js';
import { ITEM_TYPES, MS_PER_MINUTE } from '../config/constants.js';
import { validateInteger } from '../utils/validation.js';

export class Reminder extends AgendaItem {
  #minutesBefore;

  constructor(id, title, date, minutesBefore = 10, description = '') {
    super(id, title, date, description);
    this.minutesBefore = minutesBefore;
  }

  get minutesBefore() {
    return this.#minutesBefore;
  }

  set minutesBefore(value) {
    this.#minutesBefore = validateInteger(value, 0, 'Minutes before must be a whole number (0 or more).');
  }

  get type() {
    return ITEM_TYPES.REMINDER;
  }

  getSummary() {
    return `Reminder "${this.title}" on ${this.formattedDate} (alert ${this.#minutesBefore} min before)`;
  }

  isDue(now) {
    const alertTime = this.date.getTime() - this.#minutesBefore * MS_PER_MINUTE;
    return now.getTime() >= alertTime && now.getTime() < this.date.getTime();
  }

  toJSON() {
    return { ...super.toJSON(), minutesBefore: this.#minutesBefore };
  }
}
