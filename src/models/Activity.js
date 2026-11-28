// An agenda item that takes time: location and duration.

import { AgendaItem } from './AgendaItem.js';
import { ITEM_TYPES, MS_PER_MINUTE } from '../config/constants.js';
import { validateText, validateInteger } from '../utils/validation.js';

export class Activity extends AgendaItem {
  #location;
  #durationMinutes;

  constructor(id, title, date, location, description = '', durationMinutes = 60) {
    super(id, title, date, description);
    this.location = location;
    this.durationMinutes = durationMinutes;
  }

  get location() {
    return this.#location;
  }

  set location(value) {
    this.#location = validateText(value, 'The location cannot be empty for an activity.', 'The location must be 100 characters or less.');
  }

  get durationMinutes() {
    return this.#durationMinutes;
  }

  set durationMinutes(value) {
    this.#durationMinutes = validateInteger(value, 1, 'Duration must be a whole number of minutes (more than 0).');
  }

  get type() {
    return ITEM_TYPES.ACTIVITY;
  }

  getSummary() {
    return `Activity "${this.title}" at ${this.#location} on ${this.formattedDate}`;
  }

  getEndDate() {
    return new Date(this.date.getTime() + this.#durationMinutes * MS_PER_MINUTE);
  }

  toJSON() {
    return { ...super.toJSON(), location: this.#location, durationMinutes: this.#durationMinutes };
  }
}
