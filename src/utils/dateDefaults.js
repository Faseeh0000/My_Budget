export function getCurrentMonthKey() {
  return new Date().toISOString().slice(0, 7);
}
