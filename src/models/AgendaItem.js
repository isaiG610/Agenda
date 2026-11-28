// Base class for every agenda item.

import { toLocalDateString } from '../utils/dateUtils.js';
import { validateText } from '../utils/validation.js';

export class AgendaItem {
  #id;
  #title;
  #date;
  #description;

  constructor(id, title, date, description = '') {
    if (new.target === AgendaItem) {
      throw new Error('AgendaItem is abstract. Create an Activity or a Reminder.');
    }
    this.#id = id;
    this.title = title;
    this.date = date;
    this.description = description;
  }

  get id() {
    return this.#id;
  }

  get title() {
    return this.#title;
  }

  set title(value) {
    this.#title = validateText(value, 'The title cannot be empty.', 'The title must be 100 characters or less.');
  }

  get date() {
    return this.#date;
  }

  set date(value) {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      throw new Error(`Invalid date: ${value}`);
    }
    this.#date = parsed;
  }

  get description() {
    return this.#description;
  }

  set description(value) {
    if (value === undefined || value === null) {
      this.#description = '';
      return;
    }
    this.#description = String(value).trim();
  }

  get formattedDate() {
    return this.#date.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
  }

  get type() {
    throw new Error('Child classes must implement "get type()".');
  }

  getSummary() {
    throw new Error('Child classes must implement "getSummary()".');
  }

  isDue(now) {
    return false;
  }

  getEndDate() {
    return new Date(this.#date.getTime());
  }

  toJSON() {
    return {
      id: this.#id,
      type: this.type,
      title: this.#title,
      date: toLocalDateString(this.#date),
      endDate: toLocalDateString(this.getEndDate()),
      description: this.#description,
    };
  }
}
