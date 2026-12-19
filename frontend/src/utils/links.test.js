import { safeReturnPath, safeURL } from "./links";

test("only web addresses are rendered as links", () => {
  expect(safeURL("data:text/html,unsafe")).toBeUndefined();
  expect(safeURL("https://example.com/path")).toBe("https://example.com/path");
});

test("sign-in only returns to pages on this site", () => {
  expect(safeReturnPath("/clubs/4?tab=1")).toBe("/clubs/4?tab=1");
  expect(safeReturnPath("https://example.com/phish")).toBe("/");
  expect(safeReturnPath("/auth?next=/auth")).toBe("/");
  expect(safeReturnPath(null)).toBe("/");
});
