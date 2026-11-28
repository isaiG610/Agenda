// Appends one line to a file, creating its folder if needed.

import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

export async function appendLine(filePath, text) {
  try {
    await mkdir(path.dirname(filePath), { recursive: true });
    await appendFile(filePath, `${text}\n`, 'utf8');
  } catch (error) {
    console.error(`Could not write to ${filePath}: ${error.message}`);
  }
}
