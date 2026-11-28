// Talks to MySQL first, then the in-memory cache, then tells everyone.

import { Worker } from 'node:worker_threads';
import { pool } from '../config/database.js';
import { appEvents } from '../events/AppEventEmitter.js';
import { EVENTS } from '../config/constants.js';
import { createItem, rowToItem, itemToRow } from '../utils/Serializer.js';

const INSERT_SQL = 'INSERT INTO agenda_items (type, title, date, description, location, minutes_before, duration_minutes) VALUES (?, ?, ?, ?, ?, ?, ?)';
const UPDATE_SQL = 'UPDATE agenda_items SET type = ?, title = ?, date = ?, description = ?, location = ?, minutes_before = ?, duration_minutes = ? WHERE id = ?';

function rowValues(row) {
  return [row.type, row.title, row.date, row.description, row.location, row.minutes_before, row.duration_minutes];
}

class AgendaService {
  // Items by id, so lookups are fast and the timer reads memory, not MySQL.
  #items = new Map();

  async #runQuery(sql, params = []) {
    try {
      const [result] = await pool.execute(sql, params);
      return result;
    } catch (error) {
      // When MySQL is down, the error often has no message, only a code.
      const reason = error.message || error.code;
      const dbError = new Error(`Database error: ${reason}. Is MySQL running?`);
      dbError.status = 500;
      throw dbError;
    }
  }

  #buildItem(data) {
    try {
      return createItem(data);
    } catch (error) {
      error.status = 400;
      throw error;
    }
  }

  async loadAll() {
    const rows = await this.#runQuery('SELECT * FROM agenda_items ORDER BY date ASC');
    this.#items.clear();
    for (const row of rows) {
      const item = rowToItem(row);
      this.#items.set(item.id, item);
    }
    return this.#items.size;
  }

  getAll() {
    return Array.from(this.#items.values()).sort((a, b) => a.date - b.date);
  }

  getById(id) {
    const item = this.#items.get(Number(id));
    if (item === undefined) {
      const error = new Error(`Item ${id} not found.`);
      error.status = 404;
      throw error;
    }
    return item;
  }

  async create(data) {
    const item = this.#buildItem(data);
    const result = await this.#runQuery(INSERT_SQL, rowValues(itemToRow(item)));
    const rows = await this.#runQuery('SELECT * FROM agenda_items WHERE id = ?', [result.insertId]);
    // The row should be there after the insert; if not, fail with a clear error.
    if (rows.length === 0) {
      const error = new Error(`Item ${result.insertId} was inserted but could not be read back.`);
      error.status = 500;
      throw error;
    }
    const saved = rowToItem(rows[0]);
    this.#items.set(saved.id, saved);
    // Only tell everyone once MySQL has succeeded.
    appEvents.emit(EVENTS.ITEM_CREATED, saved.toJSON());
    return saved;
  }

  async update(id, data) {
    const itemId = this.getById(id).id;
    const item = this.#buildItem({ ...data, id: itemId });
    const result = await this.#runQuery(UPDATE_SQL, [...rowValues(itemToRow(item)), itemId]);
    // The row must exist in MySQL too, not only in the Map cache.
    // affectedRows === 0 means the UPDATE changed nothing in the database.
    if (result.affectedRows === 0) {
      const error = new Error(`Item ${itemId} not found in database.`);
      error.status = 404;
      throw error;
    }
    this.#items.set(itemId, item);
    // Only tell everyone once MySQL has succeeded.
    appEvents.emit(EVENTS.ITEM_UPDATED, item.toJSON());
    return item;
  }

  async remove(id) {
    const item = this.getById(id);
    const result = await this.#runQuery('DELETE FROM agenda_items WHERE id = ?', [item.id]);
    // Same check as in update(): do not delete from the cache
    // or emit ITEM_DELETED if MySQL deleted nothing.
    if (result.affectedRows === 0) {
      const error = new Error(`Item ${item.id} not found in database.`);
      error.status = 404;
      throw error;
    }
    this.#items.delete(item.id);
    // Only tell everyone once MySQL has succeeded.
    appEvents.emit(EVENTS.ITEM_DELETED, item.toJSON());
  }

  // Stats run in a worker thread so the main thread stays free.
  getStats() {
    const workerData = this.getAll().map((item) => item.toJSON());
    return new Promise((resolve, reject) => {
      const workerUrl = new URL('../workers/StatsWorker.js', import.meta.url);
      const worker = new Worker(workerUrl, { workerData });
      worker.on('message', (stats) => {
        // Node's file watcher sends its own messages through workers; those are not stats.
        if (stats.nextDays === undefined) {
          return;
        }
        appEvents.emit(EVENTS.STATS_READY, stats);
        // The worker already answered, so stop it.
        worker.terminate();
        resolve(stats);
      });
      worker.on('error', (error) => {
        worker.terminate();
        reject(error);
      });
    });
  }
}

export const agendaService = new AgendaService();
