import { cityName, hasCoordinates, kilometresBetween } from "./places";

test("map coordinates exclude absent, invalid and out of range locations", () => {
  expect(hasCoordinates({ latitude: null, longitude: 0 })).toBe(false);
  expect(hasCoordinates({ latitude: NaN, longitude: 0 })).toBe(false);
  expect(hasCoordinates({ latitude: 0, longitude: 0 })).toBe(true);
  expect(hasCoordinates({ latitude: 51.5, longitude: -0.12 })).toBe(true);
  expect(hasCoordinates({ latitude: 95, longitude: 0 })).toBe(false);
});

test("distance between two cities follows the great circle", () => {
  const london = [51.5072, -0.1276];
  const paris = [48.8566, 2.3522];
  expect(kilometresBetween(london, london)).toBe(0);
  expect(kilometresBetween(london, paris)).toBeCloseTo(344, 0);
});

test("device locations are not mistaken for city names", () => {
  expect(cityName({ name: "Leeds" })).toBe("Leeds");
  expect(cityName({ name: "Your location" })).toBe("");
});
