/**
 * The app's map. Each section has its own surface, colour and lane number, and
 * `keywords` help the feature finder match words that are not on the page.
 */
export const SECTIONS = [
  {
    id: "play",
    lane: 1,
    name: "Play",
    description: "Find your next session",
    home: "/local",
    links: [
      {
        to: "/local",
        label: "Local events",
        detail: "Find activities near your city",
        keywords: "find events ticketmaster tickets races dates",
      },
      {
        to: "/map",
        label: "Places to play",
        detail: "Courts, parks, pools and tracks",
      },
      {
        to: "/saved",
        label: "Saved plans",
        detail: "Your events, places and joined sessions",
      },
      {
        to: "/sessions/new",
        label: "Organise a session",
        detail: "Make a plan and invite people",
      },
    ],
  },
  {
    id: "follow",
    lane: 2,
    name: "Follow",
    description: "Stay in the game",
    home: "/matches",
    links: [
      {
        to: "/matches",
        label: "Match centre",
        detail: "Fixtures, scores and followed teams",
      },
      {
        to: "/leaderboards",
        label: "Standings",
        detail: "League tables and championships",
      },
      {
        to: "/watch",
        label: "Live sport & gaming",
        detail: "Sport, esports and live chess",
        keywords:
          "gaming counter-strike cs valorant league of legends lol watch streams",
      },
      {
        to: "/discover",
        label: "Explore sports",
        detail: "Find a league to follow",
      },
      {
        to: "/events",
        label: "Sports calendar",
        detail: "Fixtures in a list or calendar",
      },
    ],
  },
  {
    id: "train",
    lane: 3,
    name: "Train",
    description: "Build your own rhythm",
    home: "/mystats",
    links: [
      {
        to: "/mystats",
        label: "My activity",
        detail: "Your personal activity journal",
      },
      {
        to: "/log-workout",
        label: "Log activity",
        detail: "Record a workout or practice session",
        keywords: "timer practice athletics training exercise gaming",
      },
      {
        to: "/goals",
        label: "My goals",
        detail: "Session, distance and time targets",
      },
      {
        to: "/compare",
        label: "Compare",
        detail: "Your sessions and sourced benchmarks",
      },
    ],
  },
  {
    id: "connect",
    lane: 4,
    name: "Connect",
    description: "Find your people",
    home: "/community",
    links: [
      {
        to: "/community",
        label: "Community",
        detail: "Share progress and conversations",
      },
      {
        to: "/clubs",
        label: "Clubs & groups",
        detail: "Join a group or start your own",
      },
      {
        to: "/profile",
        label: "My profile",
        detail: "Your interests and account",
      },
    ],
  },
];

const UTILITIES = [
  {
    to: "/settings",
    label: "Settings & data export",
    detail: "Theme, units, location and your records",
    sectionName: "Tools",
  },
  {
    to: "/contact",
    label: "Contact & support",
    detail: "Get help or report a concern",
    sectionName: "Help",
  },
  {
    to: "/about",
    label: "About PlayAxis",
    detail: "The idea, data sources and credits",
    sectionName: "About",
  },
];

/** Every page the feature finder can open. */
export const FEATURES = [
  ...SECTIONS.flatMap(({ id, name, links }) =>
    links.map((link) => ({ ...link, sectionId: id, sectionName: name })),
  ),
  ...UTILITIES.map((link) => ({ ...link, sectionId: "utility" })),
];

// Local events share the /events/:id address with fixtures but belong to Play.
const LOCAL_EVENT = /^\/events\/(local-|localweb-|tm-)/;

/** The section a page belongs to, or undefined for pages outside them. */
export function sectionFor(pathname) {
  if (LOCAL_EVENT.test(pathname))
    return SECTIONS.find((section) => section.id === "play");
  return SECTIONS.find((section) =>
    section.links.some(
      ({ to }) => pathname === to || pathname.startsWith(`${to}/`),
    ),
  );
}
