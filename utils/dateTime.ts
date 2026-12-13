// JS Date.getDay(): Sunday = 0 ... Saturday = 6
// DB day_of_week:  Monday = 0 ... Sunday = 6
export function jsDayToDbDay(jsDay: number): number {
  return jsDay === 0 ? 6 : jsDay - 1;
}

export function dbDayToJsDay(dbDay: number): number {
  return dbDay === 6 ? 0 : dbDay + 1;
}

// "03:00 PM" -> "15:00", "12:00 AM" -> "00:00", "10:30 AM" -> "10:30"
export function to24HourTime(value: string): string {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})\s*([AaPp][Mm])$/);
  if (!match) return value.trim();
  const minutes = match[2];
  let hours = parseInt(match[1], 10) % 12;
  if (match[3].toUpperCase() === 'PM') hours += 12;
  return `${String(hours).padStart(2, '0')}:${minutes}`;
}
