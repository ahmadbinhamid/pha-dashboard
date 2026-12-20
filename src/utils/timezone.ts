// Hardcoded Sydney (single-market); send time is stored as UTC "HH:MM".

export const SYDNEY_TZ = "Australia/Sydney";

// Via Intl's tz database, not hardcoded +10/+11, so DST is handled.
function sydneyOffsetMinutes(referenceDate: Date): number {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone: SYDNEY_TZ,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const parts = Object.fromEntries(dtf.formatToParts(referenceDate).map((p) => [p.type, p.value]));
  // Sydney wall-clock read as UTC, minus the real instant, is the offset.
  const asIfUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
  );
  return Math.round((asIfUtc - referenceDate.getTime()) / 60_000);
}

function formatHhmm(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** UTC "HH:MM" to Sydney "HH:MM"; referenceDate lets tests pin AEST/AEDT. */
export function utcTimeToSydney(utcHhmm: string, referenceDate: Date = new Date()): string {
  const [h, m] = utcHhmm.split(":").map(Number);
  const refUtc = new Date(
    Date.UTC(referenceDate.getUTCFullYear(), referenceDate.getUTCMonth(), referenceDate.getUTCDate(), h, m),
  );
  const offset = sydneyOffsetMinutes(refUtc);
  return formatHhmm(h * 60 + m + offset);
}

/** Sydney "HH:MM" to UTC; stored value goes stale across a DST switch. */
export function sydneyTimeToUtc(sydneyHhmm: string, referenceDate: Date = new Date()): string {
  const [h, m] = sydneyHhmm.split(":").map(Number);
  const refUtc = new Date(
    Date.UTC(referenceDate.getUTCFullYear(), referenceDate.getUTCMonth(), referenceDate.getUTCDate(), h, m),
  );
  const offset = sydneyOffsetMinutes(refUtc);
  return formatHhmm(h * 60 + m - offset);
}
