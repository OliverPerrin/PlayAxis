import { dateWindow, formatDate, isWithin } from "./dates";

test("date windows use the calendar day at the destination", () => {
  const now = new Date("2026-09-26T00:30:00Z");
  expect(dateWindow("today", "America/New_York", now)).toEqual({
    date_from: "2026-09-25",
    date_to: "2026-09-25",
  });
  expect(dateWindow("weekend", "Europe/London", now)).toEqual({
    date_from: "2026-09-26",
    date_to: "2026-09-27",
  });
  expect(
    dateWindow("weekend", "Europe/London", new Date("2026-09-27T10:00:00Z")),
  ).toEqual({ date_from: "2026-09-27", date_to: "2026-09-27" });
});

test("events are matched to the calendar day at the destination", () => {
  const friday = { date_from: "2026-09-25", date_to: "2026-09-25" };
  const lateFriday = { start: "2026-09-26T00:30:00Z" };
  expect(isWithin(friday, lateFriday, "America/New_York")).toBe(true);
  expect(isWithin(friday, lateFriday, "Europe/London")).toBe(false);
  expect(isWithin(friday, { start: "2026-09-25" }, "Pacific/Auckland")).toBe(
    true,
  );
  expect(isWithin(friday, { start: null }, "UTC")).toBe(false);
});

test("missing and unreadable dates are stated rather than guessed", () => {
  expect(formatDate(null)).toBe("Date to be confirmed");
  expect(formatDate("soon")).toBe("Date to be confirmed");
});
