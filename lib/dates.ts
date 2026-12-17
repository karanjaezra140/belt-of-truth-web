// Kenya is UTC+3 all year, so a fixed shift gives the Nairobi calendar day.
const NAIROBI_OFFSET = 3 * 3_600_000;
const DAY = 86_400_000;

/** Nairobi's date as "2026-12-31". */
export const nairobiDate = (ms: number) => new Date(ms + NAIROBI_OFFSET).toISOString().slice(0, 10);

export const addDays = (date: string, days: number) =>
  new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10);

const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Nairobi", ...options });
  return (value: string) => formatter.format(new Date(value));
};

/** "Thursday 17 December" */
export const longDay = format({ weekday: "long", day: "numeric", month: "long" });
/** "Thu 17" */
export const shortDay = format({ weekday: "short", day: "numeric" });
/** "17 December 2026" */
export const fullDate = format({ day: "numeric", month: "long", year: "numeric" });