# Agenda

Agenda is an event-driven web app for scheduling everyday activities and reminders. It shows a live week dashboard, stores everything in MySQL, and updates every open browser tab in real time, without page reloads.

## Features

- Create, view, edit and delete two kinds of items:
  - **Activity**: title, date and time, duration (minutes), location, description.
  - **Reminder**: title, date and time, minutes before, description. It fires a real-time alert when `now >= date - minutesBefore`.
- Live dashboard. The main panel is a **week view** drawn on a canvas: one row per day (Monday to Sunday), activities as bars with their title, reminders as diamonds, and today's row highlighted with a red "Now" line. The hour axis fits the visible week, and **‹ Prev / Today / Next ›** (or the `←` `→` keys) move between weeks. Hovering a bar or diamond shows a tooltip with all the details, including the description (several lines become a bulleted list). Below it: the items table, a canvas bar chart (items per day, next 7 days) with counters, and recent activity. Pop-up alerts for reminders.
- The form opens in a modal dialog ("+ New item" button, or "Edit" in the table).
- Times without seconds (`10:41 PM`) and durations as `HH:MM hrs` (`02:00 hrs`) throughout the page.
- A server timer generates a **reading** every 10 seconds; each reading moves the "Now" line and updates the "Next" line.
- Data is stored in MySQL; every action is also written to `logs/audit.log`.
- Works in several browser tabs at the same time (Server-Sent Events).
- Keyboard shortcuts: `Ctrl/Cmd + S` saves the open dialog, `Esc` closes it, `←` / `→` change the week (when the dialog is closed).

## Using the app

1. Start the server and open http://localhost:3000. The console prints `Server ready at http://localhost:3000`.
2. Click **+ New item** to create an activity or a reminder. The form opens in a dialog; save with `Ctrl/Cmd + S` or the Save button. New items appear in the table **and** in the week view, and the dialog closes by itself.
3. Edit an item with **Edit** (the same dialog, pre-filled) or delete it with **Delete**.
4. Move between weeks with the **‹ Prev / Today / Next ›** buttons or the `←` `→` keys. The title changes to "Week of …", the hour axis adapts to that week, and today's row is only highlighted in the current week.
5. Hover a bar or diamond in the week view for a multi-line tooltip (title, type, day and time with duration, location or alert, and the description as a bulleted list), hover the 7-day chart for its tooltip, and hover a table row to see its details.
6. To test a reminder alert, create a reminder 3 minutes ahead with "Alert minutes before" set to 5. Within about 10 seconds a pop-up appears (only once) and the server console prints `[ALERT] ...`.
7. Stop the server with `Ctrl + C` for a clean shutdown. Items are still there after a restart because they live in MySQL.

If the form is saved with an empty title, a clear error message appears and the server keeps running.

## Tech stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 20+ with ES Modules |
| Web server | Express 5 |
| Database | MySQL (or MariaDB) with `mysql2/promise` |
| Configuration | `dotenv` |
| Real time | Server-Sent Events (native `EventSource`) |
| Frontend | Plain HTML, CSS and JavaScript (browser ES modules) |
| Charts | Hand-drawn `<canvas>` (week view and 7-day bar chart) |
| Fonts | Besley (titles) and Atkinson Hyperlegible Next (text and numbers), local `.woff2` files under the SIL Open Font License |
| Background work | `worker_threads` |

## Architecture

```
Agenda/
├── database/schema.sql          # database and table (starts empty)
├── logs/                        # audit.log is written here
├── public/                      # the dashboard (HTML, CSS, JS, fonts)
│   ├── index.html
│   ├── css/styles.css
│   ├── js/
│   │   ├── app.js               # DOM events, fetch, SSE
│   │   ├── chart.js             # 7-day canvas chart + mouse tooltip
│   │   ├── timeline.js          # week view (canvas) + mouse tooltip
│   │   └── format.js            # clock times and HH:MM durations
│   └── fonts/                   # Besley + Atkinson Hyperlegible Next (.woff2) and their OFL licenses
└── src/
    ├── server.js                # Express API, SSE, startup, shutdown, errors
    ├── config/                  # constants.js (event names), database.js (pool)
    ├── models/                  # AgendaItem (abstract), Activity, Reminder
    ├── collections/             # Queue and Stack
    ├── events/                  # AppEventEmitter (singleton), reminderTimer, listeners/
    ├── services/                # AgendaService (CRUD + Map cache)
    ├── workers/                 # StatsWorker (worker thread)
    └── utils/                   # Serializer, FileManager, dateUtils
```

Event flow:

```mermaid
flowchart LR
  Browser[Browser form] -- fetch --> Route[server.js route]
  Route --> Service[AgendaService]
  Service --> DB[(MySQL)]
  Service --> Map[Map cache]
  Service -- ITEM_CREATED / UPDATED / DELETED --> Audit[auditListener]
  Service -- ITEM_CREATED / UPDATED / DELETED --> UI[uiListener]
  Audit --> Queue[Queue] --> Log[logs/audit.log]
  Audit --> Stack[Stack: recent activity]
  Timer[reminderTimer setInterval] -- TIMER_TICK reading --> UI
  Timer -- REMINDER_DUE --> Alert[alertListener]
  Timer -- REMINDER_DUE --> Audit
  Timer -- REMINDER_DUE --> UI
  UI -- SSE --> Page[Browser re-renders week view, table, chart, toast]
```

## Class diagram (UML)

```mermaid
classDiagram
  class AgendaItem {
    <<abstract>>
    -#id
    -#title
    -#date
    -#description
    +get type()
    +getSummary()
    +isDue(now)
    +getEndDate()
    +toJSON()
  }
  class Activity {
    -#location
    -#durationMinutes
    +getEndDate()
    +toJSON()
  }
  class Reminder {
    -#minutesBefore
    +isDue(now)
    +toJSON()
  }
  class AgendaService {
    -#items: Map
    +create(data)
    +update(id, data)
    +remove(id)
    +getAll()
    +getById(id)
    +getStats()
  }
  class Serializer {
    +createItem(data)
    +rowToItem(row)
    +itemToRow(item)
  }
  AgendaItem <|-- Activity
  AgendaItem <|-- Reminder
  AgendaService --> AgendaItem : holds in Map
  AgendaService --> Serializer : uses
```

## How it works

| Area | Where it is implemented |
|---|---|
| Object-oriented design | `src/models/AgendaItem.js`, `Activity.js`, `Reminder.js` (polymorphic `isDue()` and `getEndDate()`), `src/utils/Serializer.js` (factory) |
| Event system | `src/events/AppEventEmitter.js`, `src/events/reminderTimer.js`, `src/events/listeners/*`, `src/config/constants.js` |
| Persistence (MySQL + files) | `database/schema.sql`, `src/config/database.js`, `src/services/AgendaService.js`, `src/utils/FileManager.js` |
| Data structures (Map, Set, Queue, Stack) | `src/collections/DataStructures.js`, `AgendaService.js` (Map), `reminderTimer.js` and `uiListener.js` (Set), `auditListener.js` (Queue, Stack) |
| Error handling | `src/server.js` (try/catch in routes, error middleware, `uncaughtException`, `unhandledRejection`) |
| Frontend | `public/index.html`, `public/css/styles.css`, `public/js/app.js`, `public/js/chart.js`, `public/js/timeline.js`, `public/js/format.js` |

## Events

| ID | Event | Where |
|---|---|---|
| 01 | Timer / Polling | `reminderTimer.js` `setInterval` → `TIMER_TICK` (reading: moves the "Now" line and updates "Next" in the week view) + `REMINDER_DUE` |
| 02 | System Load | `server.js` `startServer()` → `SERVER_READY`; browser `DOMContentLoaded` |
| 03 | Keyboard hotkeys | `app.js`: `Ctrl/Cmd + S` saves the form while the dialog is open, `Escape` closes the dialog, `←` / `→` change the week (only with the dialog closed and when not typing) |
| 04 | Mouse tracking | `timeline.js`: `mousemove` on the week view → HTML tooltip (several lines, built with `textContent`); `chart.js`: `mousemove` → tooltip; `mouseover` on table rows → details bar |
| 05 | Focus / Blur | `app.js`: `focusin` / `focusout` highlight the form inside the dialog; `visibilitychange` reloads data |
| 06 | Destroy / Cleanup | `server.js` `SIGINT` → `APP_SHUTDOWN`, stop timer, close SSE clients, close DB pool |
| 07 | File Watcher | `fileWatcher.js` `fs.watch` on `database/schema.sql` → `FILE_CHANGED` → audit log |
| 08 | Custom threshold alert | `REMINDER_DUE` (time left <= `minutesBefore`), `Reminder.isDue()` |
| 09 | Unhandled exception | `process.on('uncaughtException')` and `'unhandledRejection'` → `APP_ERROR` → audit |
| 10 | CRUD Data Change | `AgendaService` emits `ITEM_CREATED` / `ITEM_UPDATED` / `ITEM_DELETED` after MySQL succeeds; the browser redraws the table and the week view |
| 11 | GUI render | `uiListener` → SSE → `app.js` re-renders the week view, table, chart, counters and activity |
| 12 | Worker message | `StatsWorker` `postMessage` → service resolves the stats → `STATS_READY` |

Events with **multiple handlers**: `ITEM_CREATED` → audit + ui; `REMINDER_DUE` → alert + audit + ui.

**Timer / Polling:** `src/events/reminderTimer.js`. A `setInterval` runs every 10 s. Each tick builds a *reading* with `createReading(items, now)` and emits `TIMER_TICK`; then it calls `item.isDue(now)` on every item (polymorphism) and emits `REMINDER_DUE` once per reminder, using a `Set` of already-notified ids. In the browser, `renderReading()` in `app.js` receives each reading and redraws the week view (`drawTimeline(canvas, items, now)` in `timeline.js`) with the server time, so the "Now" line on today's row moves by itself.

**CRUD Data Change:** `src/services/AgendaService.js`. `create`, `update` and `remove` first write to MySQL, then update the `Map` cache and only then emit `ITEM_CREATED`, `ITEM_UPDATED` or `ITEM_DELETED`. The service does not know who listens: the audit log and the browser react on their own.

## Design decisions

| Decision | Alternatives considered | Why this one |
|---|---|---|
| Express + vanilla JS | NestJS, React | Fewer layers; the whole stack is plain Node.js and browser JavaScript. |
| ES Modules | CommonJS (`require`) | The modern standard for Node.js. |
| Singleton `EventEmitter` | One emitter per module | One central bus; modules stay decoupled (publishers never import subscribers). |
| One `agenda_items` table with a `type` column | One table per class | Simpler queries and one sorted list for the dashboard. |
| `mysql2` with raw SQL | ORM (Sequelize, Prisma) | The SQL is visible and controlled; `?` placeholders prevent SQL injection. |
| `Map` cache in the service | Query MySQL every time | Fast lookups by id; the timer does not query the database every 10 s. |
| Server-Sent Events | WebSockets / Socket.io, polling | Only server → browser traffic is needed; SSE is native in Node and the browser, no library. |
| Hand-made canvas charts (week view and bars) | Chart.js, a calendar library | Works offline with no external dependencies. |
| "Activity" for items that take time | "Event", or a name that only fits one kind of item | A class, a practice and a dinner are all activities. "Event" is avoided as a name because in this app an *event* is something the program reacts to. |
| Week navigation in the browser | A new API route per week | `/api/items` already sends every item, so `‹ Prev / Next ›` only redraws the canvas with another `weekOffset`. |
| Hour axis from the visible week (`getHourRange`) | A fixed 6 AM–12 AM axis | Bars use the space better; a 6-hour minimum avoids giant bars and the current hour is always included, so "Now" is visible. |
| HTML tooltip over the canvas | Text drawn on the canvas | HTML can wrap lines and show a list; `textContent` keeps user text safe. |
| Two fonts: **Besley** (serif, titles) + **Atkinson Hyperlegible Next** (sans-serif, body, table and numbers) | System fonts only; Inter / Roboto; a thin elegant serif | Besley is a Clarendon-style serif: elegant with character, and its solid wedge serifs stay readable at small sizes. Atkinson Hyperlegible was made by the Braille Institute so letters are hard to confuse (I / l / 1, 0 / O). Numbers use `tabular-nums`, so times and counters do not jump when they change. |
| Fonts as local files in `public/fonts` | Google Fonts by URL | The app works **without internet** and looks the same on every computer. Both fonts use the SIL Open Font License (OFL), which allows sharing them in the repo; the license files are next to the fonts. Each file is a variable font (one file for all weights). |
| Jewel-tone palette: sapphire, emerald, coral, amber, magenta, turquoise (+ amethyst for reminders) | Neon colors; one color for everything; purple gradients | Saturated but deep colors look lively and still serious. Every activity gets a color with `PALETTE[item.id % PALETTE.length]` in `timeline.js`: one line, no database changes, and the same activity always has the same color. Text inside a bar is white on dark colors and dark on light ones (amber, turquoise); all text passes WCAG AA (4.5:1). Reminders use amethyst, a color outside the activity palette, so a diamond never looks like an activity. |
| Deep sapphire brand band in the header | Gray header | Gives the page identity without coloring every panel; the same color frames the main panel (week view). |
| `getEndDate()` in the models | Computing the end time in the browser | Polymorphism: `AgendaItem` returns the start date, `Activity` overrides it with start + `durationMinutes`; `toJSON()` sends `endDate` so the browser only draws. |
| Worker thread for statistics | Compute in the main thread | Heavy work leaves the main event loop free. |
| `Queue`, `Stack`, `Set` | Plain arrays | Queue: log lines are written one by one, in order. Stack: newest activity first (max 10). Set: a reminder alerts only once, and each SSE client is stored once. |

## Installation

Follow the steps in order. The database must be running **before** you start the app.

### 1. Install the prerequisites

- **Node.js 20 or newer** (LTS) from https://nodejs.org.
- **MySQL or MariaDB**. Either one works:
  - macOS: `brew install mysql`, then start it with `brew services start mysql`.
  - Windows: install MySQL with the MySQL Installer from https://dev.mysql.com (choose "Server Only" or "Developer Default"), or install MariaDB. Then make sure the database service is running (Services app: `MySQL80` for MySQL, or the MariaDB service).

### 2. Clone the project

```bash
git clone https://github.com/isaiG610/Agenda.git
cd Agenda
```

### 3. Install the dependencies

```bash
npm install
```

### 4. Create a database user for the app

Open the database command line as root (`mysql -u root -p`) and run:

```sql
CREATE USER 'agenda_user'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON agenda_db.* TO 'agenda_user'@'localhost';
FLUSH PRIVILEGES;
```

(You can also use `root` directly in `.env`, but a dedicated user is the recommended setup.)

### 5. Create your `.env` file

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

On Windows PowerShell use `Copy-Item .env.example .env` instead of `cp`. The values to fill in are `DB_HOST` (usually `localhost`), `DB_PORT` (`3306`, the database port), `DB_USER`, `DB_PASSWORD`, `DB_NAME` (`agenda_db`) and `PORT` (`3000`, the port of the web app). See [Configuration](#configuration).

### 6. Create the database and the table

This creates `agenda_db` and the empty `agenda_items` table. It **resets** the table, so it deletes everything in it:

```bash
mysql -u root -p < database/schema.sql
```

On Windows, if `mysql` is not in your PATH (for example with MariaDB), use the full path in a **cmd** terminal (PowerShell does not support `<` redirection):

```cmd
"C:\Program Files\MariaDB 12.3\bin\mariadb.exe" -u root -p < database/schema.sql
```

Adjust the path to match your own installation.

### 7. Start the app

```bash
npm run dev     # development mode: restarts automatically when a file changes
npm start       # normal mode
```

Then open http://localhost:3000 in your browser.

To stop the app, press `Ctrl + C` in the terminal.

### Troubleshooting

- `Cannot connect to MySQL. Check your .env file.` means the server could not reach the database, and it exits. Check in this order: (1) the database service is running, (2) the credentials in `.env` are correct, (3) `DB_PORT` is `3306` (the database) and not `3000` (the web app).
- If the app starts but the dashboard is empty, the table has no rows yet: create your first item with the "+ New item" button.

## Configuration

Settings live in `.env` (see `.env.example`). `.env` is ignored by git, so passwords never reach the repository.

| Variable | Default | Description |
|---|---|---|
| `DB_HOST` | `localhost` | MySQL host |
| `DB_PORT` | `3306` | MySQL port |
| `DB_USER` | `agenda_user` | MySQL user for the app |
| `DB_PASSWORD` | — | MySQL password for that user |
| `DB_NAME` | `agenda_db` | Database name |
| `PORT` | `3000` | Port the web server listens on |

## API endpoints

| Method | Route | Action | Success |
|---|---|---|---|
| GET | `/api/items` | List all items (sorted by date) | 200 |
| GET | `/api/items/:id` | Get one item | 200 |
| POST | `/api/items` | Create an item | 201 |
| PUT | `/api/items/:id` | Update an item | 200 |
| DELETE | `/api/items/:id` | Delete an item | 204 |
| GET | `/api/stats` | Statistics from the worker thread | 200 |
| GET | `/api/activity` | Recent activity (Stack, newest first) | 200 |
| GET | `/api/events` | Server-Sent Events stream | 200 |

Errors always return JSON: `{ "error": "message" }` with status 400 (invalid data), 404 (not found) or 500 (server/database error).

Example bodies for `POST /api/items` (`durationMinutes` is optional, default 60):

```json
{ "type": "activity", "title": "Data Structures class", "date": "2026-11-25T15:00", "durationMinutes": 120, "location": "Room B", "description": "" }
{ "type": "reminder", "title": "Submit homework", "date": "2026-11-25T18:00", "minutesBefore": 30, "description": "Upload the PDF" }
```

Every item in the responses also has `endDate` (same format as `date`).

## Project structure

| File | Purpose |
|---|---|
| `src/server.js` | Express app, REST API, SSE endpoint, startup, shutdown, global errors |
| `src/config/constants.js` | Event names, item types, timer interval |
| `src/config/database.js` | MySQL pool, `testConnection()`, `closePool()` |
| `src/models/AgendaItem.js` | Abstract base class (private fields, validation, `getEndDate`, `toJSON`) |
| `src/models/Activity.js` | Activity (adds `location` and `durationMinutes`, overrides `getEndDate`) |
| `src/models/Reminder.js` | Reminder (adds `minutesBefore`, overrides `isDue`) |
| `src/collections/DataStructures.js` | `Queue` and `Stack` |
| `src/events/AppEventEmitter.js` | The singleton event bus |
| `src/events/reminderTimer.js` | Timer: readings and reminder checks |
| `src/events/fileWatcher.js` | File watcher: emits `FILE_CHANGED` when `database/schema.sql` changes |
| `src/events/listeners/auditListener.js` | Writes `logs/audit.log`, keeps recent activity |
| `src/events/listeners/alertListener.js` | Console alert for due reminders |
| `src/events/listeners/uiListener.js` | Sends events to the browser through SSE |
| `src/services/AgendaService.js` | CRUD + `Map` cache + CRUD events |
| `src/workers/StatsWorker.js` | Statistics in a worker thread |
| `src/utils/Serializer.js` | DB row ↔ object ↔ JSON, `createItem()` factory |
| `src/utils/FileManager.js` | Async append to files |
| `src/utils/dateUtils.js` | `toLocalDateString()` for `datetime-local` inputs |
| `public/js/app.js` | Dashboard logic (DOM, fetch, SSE, hotkeys, focus) |
| `public/js/chart.js` | 7-day canvas chart and tooltip |
| `public/js/timeline.js` | Week view (canvas, one row per day), `getHourRange()`, `getWeekDays()` and the HTML tooltip |
| `public/js/format.js` | `formatClock()`, `formatDate()`, `formatDuration()` (`HH:MM hrs`) |
| `public/fonts/` | Local font files (`.woff2`) and their OFL licenses |

## AI assistance

AI assistance was used for code corrections and for the visual frontend (dashboard layout and styling).
