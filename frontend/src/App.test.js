import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { mockApi, openApp, resetApp } from "./testing/app";

beforeEach(resetApp);

test.each([
  ["/", "What’s your next move?"],
  ["/events?q=football", "The sporting calendar"],
  ["/map", "Find your place."],
  ["/discover", "Explore sports"],
  ["/matches", "Match centre"],
  ["/leaderboards", "League standings"],
  ["/mystats", "My activity"],
  ["/log-workout", "Log an activity"],
  ["/compare", "Compare your effort"],
  ["/community", "The community"],
  ["/profile", "My profile"],
  ["/settings", "Settings"],
  ["/auth", "Good to have you back."],
  ["/auth?mode=register", "Make it your own."],
  ["/about", "A world of sport. A place for you."],
  ["/privacy", "Privacy at PlayAxis"],
  ["/terms", "A few ground rules"],
  ["/contact", "Let’s talk"],
  ["/local", "What’s happening nearby?"],
  ["/sessions/new", "Make the first move."],
  ["/goals", "A goal of your own."],
  ["/clubs", "Good company. Your kind of play."],
  ["/saved", "A few good plans."],
  ["/watch", "Live now"],
  ["/missing-page", "Let’s get you back in the game."],
])("a guest can open %s directly", async (path, heading) => {
  await openApp(path);
  expect(
    await screen.findByRole("heading", { level: 1, name: heading }),
  ).toBeInTheDocument();
  expect(window.location.pathname).toBe(path.split("?")[0]);
  expect(document.title).toMatch(/ \| PlayAxis$/);
});

test("the feature finder leads straight to goals", async () => {
  await openApp("/");
  fireEvent.click(screen.getByRole("button", { name: "All features" }));
  const dialog = screen.getByRole("dialog");
  fireEvent.change(within(dialog).getByLabelText("Find a feature"), {
    target: { value: "goals" },
  });
  fireEvent.click(within(dialog).getByRole("link", { name: /My goals/ }));
  expect(
    await screen.findByRole("heading", { name: "A goal of your own." }),
  ).toBeInTheDocument();
  expect(window.location.pathname).toBe("/goals");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("signing in returns to the page and club that asked for it", async () => {
  await openApp("/sessions/new?club=42");
  const gate = within(screen.getByRole("main"));
  const link = gate.getByRole("link", { name: "Sign in" });
  expect(new URL(link.href).searchParams.get("next")).toBe(
    "/sessions/new?club=42",
  );
});

test("home asks for fixture highlights, not the whole calendar", async () => {
  const fixture = { id: "1", name: "Upcoming fixture", league: "NBA" };
  mockApi({ "/events?highlights=true": { events: [fixture], total: 600 } });
  await openApp("/");
  expect(await screen.findByText("Upcoming fixture")).toBeInTheDocument();
  const requests = fetch.mock.calls.filter(([url]) => /\/events\?/.test(url));
  expect(requests).toHaveLength(1);
});

test("filtering saved events does not call the providers", async () => {
  await openApp("/events");
  await screen.findByText("No matching upcoming events");
  fireEvent.click(screen.getByRole("checkbox"));
  fetch.mockClear();
  fireEvent.change(screen.getByLabelText("Filter by league"), {
    target: { value: "epl" },
  });
  await waitFor(() => expect(window.location.search).toBe("?sport=epl"));
  expect(fetch).not.toHaveBeenCalled();
});

test("gaming broadcasts can be narrowed to one game", async () => {
  await openApp("/watch?category=esports");
  fireEvent.change(screen.getByLabelText("Choose a game"), {
    target: { value: "valorant" },
  });
  await waitFor(() =>
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining("/streams?category=valorant"),
      expect.anything(),
    ),
  );
  expect(window.location.search).toBe("?category=valorant");
});
