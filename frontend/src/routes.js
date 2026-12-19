import { lazy } from "react";
import HomePage from "./pages/HomePage";

/** Every page, with the title shown in the browser tab. */
const routes = [
  { path: "/", title: "Overview", Page: HomePage },

  // Play
  {
    path: "/local",
    title: "Local events",
    Page: lazy(() => import("./pages/LocalEventsPage")),
  },
  {
    path: "/map",
    title: "Places to play",
    Page: lazy(() => import("./pages/MapPage")),
  },
  {
    path: "/saved",
    title: "Saved plans",
    Page: lazy(() => import("./pages/SavedPage")),
  },
  {
    path: "/sessions/new",
    title: "Organise a session",
    Page: lazy(() => import("./pages/CreateSessionPage")),
  },

  // Follow
  {
    path: "/matches",
    title: "Match centre",
    Page: lazy(() => import("./pages/MatchesPage")),
  },
  {
    path: "/leaderboards",
    title: "Standings",
    Page: lazy(() => import("./pages/StandingsPage")),
  },
  {
    path: "/watch",
    title: "Watch live",
    Page: lazy(() => import("./pages/WatchPage")),
  },
  {
    path: "/discover",
    title: "Discover",
    Page: lazy(() => import("./pages/DiscoverPage")),
  },
  {
    path: "/events",
    title: "Events",
    Page: lazy(() => import("./pages/EventsPage")),
  },
  {
    path: "/events/:id",
    title: "Event details",
    Page: lazy(() => import("./pages/EventDetailPage")),
  },

  // Train
  {
    path: "/mystats",
    title: "My activity",
    Page: lazy(() => import("./pages/ActivityPage")),
  },
  {
    path: "/log-workout",
    title: "Log activity",
    Page: lazy(() => import("./pages/LogWorkoutPage")),
  },
  {
    path: "/goals",
    title: "My goals",
    Page: lazy(() => import("./pages/GoalsPage")),
  },
  {
    path: "/compare",
    title: "Compare",
    Page: lazy(() => import("./pages/ComparePage")),
  },

  // Connect
  {
    path: "/community",
    title: "Community",
    Page: lazy(() => import("./pages/CommunityPage")),
  },
  {
    path: "/clubs",
    title: "Clubs & groups",
    Page: lazy(() => import("./pages/ClubsPage")),
  },
  {
    path: "/clubs/:id",
    title: "Club details",
    Page: lazy(() => import("./pages/ClubDetailPage")),
  },
  {
    path: "/profile",
    title: "My profile",
    Page: lazy(() => import("./pages/ProfilePage")),
  },

  // Account, help and legal
  {
    path: "/auth",
    title: "Sign in",
    Page: lazy(() => import("./pages/AuthPage")),
  },
  {
    path: "/settings",
    title: "Settings",
    Page: lazy(() => import("./pages/SettingsPage")),
  },
  {
    path: "/about",
    title: "About",
    Page: lazy(() => import("./pages/AboutPage")),
  },
  {
    path: "/privacy",
    title: "Privacy",
    Page: lazy(() => import("./pages/PrivacyPage")),
  },
  {
    path: "/terms",
    title: "Terms",
    Page: lazy(() => import("./pages/TermsPage")),
  },
  {
    path: "/contact",
    title: "Contact",
    Page: lazy(() => import("./pages/ContactPage")),
  },
  {
    path: "*",
    title: "Page not found",
    Page: lazy(() => import("./pages/NotFoundPage")),
  },
];

export default routes;
