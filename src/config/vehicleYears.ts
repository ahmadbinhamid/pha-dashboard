// Year list bounded to 1900-2100; newest first to minimize scrolling.
const MIN_VEHICLE_YEAR = 1900;
const MAX_VEHICLE_YEAR = new Date().getFullYear() + 1;

export const VEHICLE_YEAR_OPTIONS: string[] = Array.from(
  { length: MAX_VEHICLE_YEAR - MIN_VEHICLE_YEAR + 1 },
  (_, i) => String(MAX_VEHICLE_YEAR - i),
);

/** The same years as dropdown options. */
export const VEHICLE_YEAR_SELECT_OPTIONS = VEHICLE_YEAR_OPTIONS.map((year) => ({ value: year, label: year }));
