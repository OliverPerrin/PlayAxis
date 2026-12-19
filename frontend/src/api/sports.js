import { cached } from "./client";

const PAGE_SIZE = 200;
const PAGES_AT_ONCE = 3;

/** Every upcoming fixture that matches, gathered across result pages. */
export async function getEvents({ query = "", sport = "" } = {}) {
  const getPage = (page) =>
    cached(
      `/events?${new URLSearchParams({
        q: query,
        limit: PAGE_SIZE,
        ...(sport && { sport }),
        ...(page > 1 && { page }),
      })}`,
    );
  const first = await getPage(1);
  const events = [...first.events];
  const pageCount = Math.ceil(first.total / PAGE_SIZE);
  // Fetch a few pages at a time: quicker than one by one, gentle on the API.
  for (let start = 2; start <= pageCount; start += PAGES_AT_ONCE) {
    const size = Math.min(PAGES_AT_ONCE, pageCount - start + 1);
    const pages = await Promise.all(
      Array.from({ length: size }, (_, index) => getPage(start + index)),
    );
    events.push(...pages.flatMap((page) => page.events));
    if (pages.some((page) => !page.events.length)) break;
  }
  const unique = new Map(events.map((event) => [event.id, event]));
  return { ...first, events: [...unique.values()] };
}

export const getEventHighlights = () => cached("/events?highlights=true");
export const getEventById = (id) => cached(`/events/${encodeURIComponent(id)}`);

export const listSports = () => cached("/sports", 3600000);
export const getSportsEvents = (sport) =>
  cached(`/sports/${encodeURIComponent(sport)}`);
export const getStandings = (sport) =>
  cached(`/sports/${encodeURIComponent(sport)}/standings`, 300000);

export const searchTeams = (query) =>
  cached(`/sports/teams/search?q=${encodeURIComponent(query)}`);
export const getTeamEvents = (id) =>
  cached(`/sports/teams/${encodeURIComponent(id)}/events`);

export const getStreams = (category) =>
  cached(`/streams?category=${encodeURIComponent(category)}`);
