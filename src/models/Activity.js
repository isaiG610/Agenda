// src/models/Activity.js
// ------------------------------------------------------------
// An activity: an AgendaItem that also has a location and a duration.
// Rubric: POO (inheritance with extends/super, polymorphism).
// ------------------------------------------------------------

import { AgendaItem } from './AgendaItem.js';
import { ITEM_TYPES, MS_PER_MINUTE } from '../config/constants.js';
import { validateText, validateInteger } from '../utils/validation.js';

export class Activity extends AgendaItem {
  #location;
  #durationMinutes;

  constructor(id, title, date, location, description = '', durationMinutes = 60) {
    // [POO] super() runs the parent constructor (validates id, title, date...).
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

  // Must be a whole number greater than 0 (it comes from a form, so we convert it).
  set durationMinutes(value) {
    this.#durationMinutes = validateInteger(value, 1, 'Duration must be a whole number of minutes (more than 0).');
  }

  // [POO] Override of the abstract getter.
  get type() {
    return ITEM_TYPES.ACTIVITY;
  }

  // [POO] Override: each class describes itself in its own way.
  getSummary() {
    return `Activity "${this.title}" at ${this.#location} on ${this.formattedDate}`;
  }

  // [POO] Override: an activity ends "durationMinutes" after it starts.
  getEndDate() {
    return new Date(this.date.getTime() + this.#durationMinutes * MS_PER_MINUTE);
  }

  // [POO] Override: parent fields + our own fields.
  toJSON() {
    return { ...super.toJSON(), location: this.#location, durationMinutes: this.#durationMinutes };
  }
}
