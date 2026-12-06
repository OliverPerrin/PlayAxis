# PlayAxis design direction

PlayAxis looks like a sports ground photographed from above. Each section is a playing surface: a flat, saturated field of colour carrying white painted lines, with dark asphalt between the courts. The idea comes from the product itself, which puts sport, gaming, events and community on one site the way a public sports complex puts different courts side by side.

## The system

**Surfaces.** Four colours, one per section, used as large flat fields and never as gradients.

| Section | Surface | Colour | Painted lines |
| --- | --- | --- | --- |
| Play | Sun court | `#f6c544`, dark text | Basketball half court |
| Follow | Hard court | `#2557e8`, white text | Tennis court |
| Train | Clay track | `#d2431f`, white text | Track bend with lane numbers |
| Connect | Orchid court | `#b5359c`, white text | Four square |

Gaming uses asphalt with a chessboard. Pages outside the four sections (settings, about, legal) use asphalt with a centre circle. The page heading of every screen is a strip of its section's surface, so colour tells you where you are.

**Lines.** The drawings in `frontend/src/components/ui/CourtLines.js` are original and share one 3px white stroke. Smaller parts of the interface repeat the idea: the empty state is a centre circle on a halfway line, the loading indicator is a dot lapping a track, progress bars are lanes with a runner at the head, and a notice has a sideline down its left edge.

**Numbers.** Dates are race bibs with pin holes. Scores sit on a scoreboard tile. Ranks, timers and totals are set in condensed numerals.

**Type along one axis.** All text is Archivo, a single variable family, used along its width axis: condensed for numerals, normal for reading, expanded for headlines. Navigation and court titles widen on hover and when active. The wordmark sets PLAY condensed and AXIS expanded, and the two trade widths on hover. The font is self-hosted through `@fontsource-variable/archivo`; no font request leaves the site.

**The mark.** Four surfaces divided by two white axes with a centre circle.

## Layout

An asphalt top bar holds the wordmark, the four sections as numbered lanes, the feature finder, and the city, theme and account controls. The bar's lower edge is a painted line; the current section paints its stretch of it in its own colour. Hovering a lane, or using the arrow button beside it, opens that section's menu: a small court in the section's colour listing its pages with a line about each. Inside a section, its pages also sit in a row under the bar. Below 1024px the lanes move to a bottom tab bar and that row stays pinned under the top bar. The feature finder (Ctrl/Command K) lists every destination on any screen size.

The first version of this design put the navigation in a 272px sidebar. It was replaced because four sections left most of the column empty, repeated the overview's courts beside them, and took width from the pages.

The overview opens with five courts arranged like a complex seen from above: events, athletics, community, matchday and gaming. Each court is one large target with one or two secondary links.

Sheets (white in light mode, charcoal in dark) hold lists, tables and forms. They have no borders or shadows; the ground colour separates them.

## Themes

Light mode is daylight on pale concrete. Dark mode is the same ground under floodlights. The four surfaces keep their colour in both; only the ground, sheets and text change. Text that takes a section colour on a sheet uses a darker (light mode) or lighter (dark mode) version of the hue.

## Stylesheets

`frontend/src/styles/` holds the system in the order it is loaded: `tokens.css` (colours, radii, section accents), `base.css` (reset, type, buttons, fields), `shell.css` (top bar, section menus, tab bar, dialogs), `courts.css` (surfaces, page headings, overview), `components.css` (sheets, rows, tables, states) and `pages.css` (page-specific layout).

## Reference study

The references informed product principles, not layouts, assets or branding:

- [Strava](https://www.strava.com/features): connect the activity record with progress and community. PlayAxis applies that to exercise, gaming practice and chess through its journal, timer, goals and groups.
- [Wispr Flow](https://wisprflow.ai/): a calm surface and clear primary choices. Each court on the overview has one primary action.
- [Linear](https://linear.app/) and its [search documentation](https://linear.app/docs/search): consistent navigation and fast access to features. The PlayAxis feature finder supports Ctrl/Command K and terms such as gaming, VALORANT, practice and tickets.
- [Flashscore](https://www.flashscore.com/), [Strava](https://www.strava.com/), [Komoot](https://www.komoot.com/discover) and [Meetup](https://www.meetup.com/find/): each keeps a handful of top-level sections in a top bar and puts the pages of a section in a second row or a dropdown. PlayAxis follows that arrangement for its four sections.
- [Ticketmaster](https://www.ticketmaster.co.uk/): make location, category and dates obvious when finding something to attend. PlayAxis presents community sessions, dated ticketed events and organiser websites with distinct actions.

## Audience journeys

| Starting point | Available paths |
| --- | --- |
| Athletics | Log an activity, run the timer, set goals, compare sessions, find clubs and places |
| Gaming | Browse live creators by game, watch live chess, record practice, find gaming groups and organise in-person sessions |
| Events and experiences | Filter by location/category/date, see venue coordinates, save plans, join community sessions and visit booking pages |
| Spectating | Follow teams, browse fixtures/results, open standings and watch available broadcasts |

Event listings and live gaming use the provider images already available. The basemap is greyscale so markers and the surrounding interface carry the colour.

## Honest presentation

- Game-category Twitch streams include creators and competitive play. They are not presented as a verified tournament schedule.
- Public NBA records are calculated from complete regular-season games, with no invented official tiebreak rank.
- Google Search results are organiser websites, not dated events. They have no fabricated dates or map positions.
- Date filters use the destination timezone where known. Venue details and uncertain times remain source-dependent.
- Clubs and hosted sessions currently use physical cities and venues. Online matchmaking, game-account synchronization and gaming tournament standings are outside the implemented coverage.

## Strava decision

Strava account linking is intentionally not implemented. The user chose to keep PlayAxis entirely free. Strava’s current [Standard API requirements](https://developers.strava.com/docs/getting-started/) require an app-owner subscription; the [official FAQ](https://communityhub.strava.com/developers-knowledge-base-14/strava-api-faq-12906) says existing subscribers pay no additional API fee. No subscription, developer application or OAuth connection was created. Manual activity logging and the timer remain available.
