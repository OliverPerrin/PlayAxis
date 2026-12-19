import { fireEvent, screen, within } from "@testing-library/react";
import { mockApi, openApp, resetApp } from "../testing/app";

beforeEach(resetApp);

test("searching for a meeting city never publishes the session", async () => {
  const paris = {
    id: 1,
    name: "Paris",
    country: "France",
    latitude: 48.85,
    longitude: 2.35,
  };
  mockApi({ "/locations": { locations: [paris] } });
  await openApp("/sessions/new", { signedIn: true });
  fireEvent.click(
    await screen.findByRole("button", {
      name: "Add a meeting point on the map",
    }),
  );
  const page = within(screen.getByRole("main"));
  fireEvent.change(page.getByLabelText("Search for a city"), {
    target: { value: "Paris" },
  });
  fireEvent.click(page.getByRole("button", { name: "Find city" }));
  fireEvent.click(await page.findByRole("button", { name: /Paris.*France/ }));
  expect(screen.getByLabelText("City or town")).toHaveValue("Paris");
  expect(fetch).not.toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ method: "POST" }),
  );
});

test("organiser websites are listed without inventing event details", async () => {
  const club = {
    id: "club-site",
    name: "Cycling Club",
    domain: "example.org",
    url: "https://example.org/rides",
    description: "Weekly rides",
  };
  mockApi({ "/discovery/events": { events: [], organisers: [club] } });
  await openApp("/local");
  fireEvent.click(screen.getByRole("button", { name: "Search local events" }));
  expect(
    await screen.findByRole("link", { name: "Browse organiser" }),
  ).toHaveAttribute("href", club.url);
  expect(
    screen.getByText(/Website results are not filtered by date/),
  ).toBeInTheDocument();
  expect(
    screen.queryByText("Nothing matched this search."),
  ).not.toBeInTheDocument();
});

test("the map shows sessions while the slower events feed loads", async () => {
  const session = {
    id: "local-1",
    name: "Ready community session",
    sport: "running",
    latitude: 51.5072,
    longitude: -0.1276,
  };
  let finishListings;
  mockApi({
    "/discovery/events": () =>
      new Promise((resolve) => {
        finishListings = () => resolve({ events: [] });
      }),
    "/sessions": { events: [session] },
  });
  await openApp("/map?layer=events");
  expect(
    await screen.findByRole("button", { name: /Ready community session/ }),
  ).toBeInTheDocument();
  expect(screen.getByText(/Searching this area/)).toBeInTheDocument();
  finishListings();
  expect(await screen.findByText(/1 mapped events/)).toBeInTheDocument();
});
