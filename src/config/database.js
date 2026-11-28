// MySQL connection pool, set up from the .env file.

import 'dotenv/config';
import mysql from 'mysql2/promise';

export const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
});

export async function testConnection() {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch (error) {
    console.error(`MySQL error: ${error.message}`);
    return false;
  }
}

export async function closePool() {
  try {
    await pool.end();
    console.log('Database pool closed.');
  } catch (error) {
    console.error(`Could not close the database pool: ${error.message}`);
  }
}
