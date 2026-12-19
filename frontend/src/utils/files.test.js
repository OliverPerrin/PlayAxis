import { calendarFile } from "./files";

test("calendar export refuses missing dates and escapes event metadata", () => {
  expect(calendarFile({ id: "1", start: null })).toBeNull();
  const value = calendarFile({
    id: "1",
    name: "Run, meet; play\nMore",
    start: "2026-09-22T16:00:00Z",
    venue: "Park",
    url: "data:text/html,unsafe",
  });
  expect(value).toContain("DTSTART:20260922T160000Z");
  expect(value).toContain("SUMMARY:Run\\, meet\\; play\\nMore");
  expect(value).not.toContain("URL:");
});
