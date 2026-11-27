export function exportNotes(notes) {
  if (!Array.isArray(notes) || notes.some((note) => typeof note !== "string")) {
    throw new TypeError("Expected an array of note strings.");
  }
  return JSON.stringify({ notes }, null, 2);
}
