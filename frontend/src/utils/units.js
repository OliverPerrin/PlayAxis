const METRES_PER_MILE = 1609.344;

const isImperial = (units) => units === "imperial";

export const distanceUnit = (units) => (isImperial(units) ? "mi" : "km");
export const distanceUnitName = (units) => (isImperial(units) ? "miles" : "km");
export const metresPerUnit = (units) =>
  isImperial(units) ? METRES_PER_MILE : 1000;

/** A distance in the reader's units, without the unit: "5.2". */
export function distanceValue(metres, units) {
  return (metres / metresPerUnit(units)).toLocaleString(undefined, {
    maximumFractionDigits: 1,
  });
}

/** A distance in the reader's units: "5.2 km". */
export function formatDistance(metres, units) {
  if (metres == null) return "Not recorded";
  return `${distanceValue(metres, units)} ${distanceUnit(units)}`;
}
