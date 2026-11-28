-- Creates the database and the empty table. Run it with:
--   mysql -u <user> -p < database/schema.sql
-- It drops the table first, so it also deletes everything in it.

CREATE DATABASE IF NOT EXISTS agenda_db;
USE agenda_db;

DROP TABLE IF EXISTS agenda_items;

-- One table for activities and reminders. The "type" column says
-- which class each row becomes in JavaScript.
CREATE TABLE agenda_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  type ENUM('activity', 'reminder') NOT NULL,
  title VARCHAR(100) NOT NULL,
  date DATETIME NOT NULL,
  description TEXT,
  location VARCHAR(100) NULL,      -- only activities
  minutes_before INT NULL,         -- only reminders
  duration_minutes INT NULL,       -- only activities
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
