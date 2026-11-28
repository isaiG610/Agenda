// src/utils/validation.js
// ------------------------------------------------------------
// Shared validation for the models, so the same checks are not
// copied in AgendaItem, Activity and Reminder. The error messages
// are exactly the ones the models used before, so the API errors
// shown in the browser do not change.
// ------------------------------------------------------------

// Text must be a non-empty string of at most maxLength characters.
// Returns the trimmed text.
export function validateText(value, emptyMessage, tooLongMessage, maxLength = 100) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(emptyMessage);
  }
  if (value.trim().length > maxLength) {
    throw new Error(tooLongMessage);
  }
  return value.trim();
}

// Value must be a whole number of at least min (it comes from a form,
// so we convert it first). Returns the number.
export function validateInteger(value, min, errorMessage) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < min) {
    throw new Error(errorMessage);
  }
  return number;
}
