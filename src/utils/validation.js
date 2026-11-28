// The checks the models share, with the same error messages.

export function validateText(value, emptyMessage, tooLongMessage, maxLength = 100) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(emptyMessage);
  }
  if (value.trim().length > maxLength) {
    throw new Error(tooLongMessage);
  }
  return value.trim();
}

export function validateInteger(value, min, errorMessage) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < min) {
    throw new Error(errorMessage);
  }
  return number;
}
