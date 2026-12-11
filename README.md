# Qued

Qued is a movie and television tracking application developed for CPRG306 — Web Development 2 at SAIT. It brings title discovery, personal watchlists and reviews together so users can find something to watch, keep track of what they have seen and revisit their favourite titles.

The application uses The Movie Database (TMDB) for catalogue information and Supabase for authentication and persistent user data. Guests can explore the catalogue and read community reviews, while signed-in users have access to their own watchlist, favourites, viewing history and profile.

## Features

| Feature | Description |
| --- | --- |
| Account management | Email and password registration, sign-in, sign-out and editable profiles. |
| Title discovery | Trending titles, upcoming movies, popular and top-rated movies and TV shows. |
| Search | Search by title, filter by media type and genre, browse by popularity or rating, and navigate result pages. |
| Title details | Movie and TV information, artwork, TMDB ratings, cast and crew, movie trailers when available, and television season information. |
| Personal watchlist | Save titles, search and filter saved entries, change the display order, remove entries or mark them watched. |
| Viewing history and favourites | Keep track of completed titles and favourite movies or shows independently of the watchlist. |
| Reviews and ratings | Rate titles from 0.5 to 5 stars, optionally write a review, and edit or delete your own review. |
| Recommendations | Discover related titles and genres based on the first eight entries in your watchlist. |
| Viewing journal | View personal rating statistics, recent reviews, paginated review history, favourites and viewing activity. |

Marking a title watched from the watchlist adds it to viewing history and removes it from the queue. On a title's details page, the watched control changes viewing history only, allowing users to keep a title in their watchlist for a future rewatch.

## Technologies

| Technology | Purpose |
| --- | --- |
| Next.js 16 | App Router, page routing, server-side API handlers and production builds. |
| React 19 | Interactive components, form state and shared authentication context. |
| TypeScript | Typed catalogue responses, component props and application data. |
| Tailwind CSS 4 | Responsive layouts and consistent interface styling. |
| Supabase | Authentication, PostgreSQL, database constraints and Row Level Security. |
| TMDB API | Movie and television metadata, artwork and discovery results. |

Supabase was used in place of Firebase. Its relational database was a good fit for the relationships between accounts, catalogue titles, reviews and personal collections.

## Getting started

### Requirements

- Node.js and npm (development and final validation used Node.js 24 and npm 12).
- Access to a configured Supabase project for Qued.
- A TMDB API read access token.

### Installation

```bash
git clone https://github.com/IanVanderkley/Movie-TvTracker.git
cd Movie-TvTracker
npm ci
cp .env.example .env.local
```

Open `.env.local` and provide the following values:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
TMDB_READ_ACCESS_TOKEN=
USE_MOCK_TMDB=false
```

The Supabase URL and publishable key are used by the browser. The TMDB read access token is used only by server-side API handlers.

Set `USE_MOCK_TMDB=true` to use sample catalogue data in supported development routes. This does not replace Supabase or provide offline authentication, and the mock catalogue is disabled in production.

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). To test registration with email confirmation, configure the Supabase Auth redirect allowlist to include `http://localhost:3000/auth/callback` and the corresponding callback URL for the deployed application.

### Database setup

The group's existing Supabase project contains the application schema. The SQL files in [`docs/database/`](docs/database/) record the migrations used to extend the original database and the associated security rehearsals.

These migrations assume the original database schema already exists; they are not a complete blank-database installation script. Do not rerun them against the existing hosted project. The rehearsal scripts are intended for disposable databases in the appropriate pre-migration state.

## Application structure

| Location | Responsibility |
| --- | --- |
| `app/page.tsx` | Homepage entry point. |
| `app/search/` | Catalogue search and browsing. |
| `app/movies/[id]/`, `app/tv/[id]/` | Title details. |
| `app/sign-in/`, `app/auth/callback/` | Authentication and email confirmation. |
| `app/account/` | Profile, watchlist and personal viewing journal. |
| `app/components/` | Shared UI and feature-specific components. |
| `app/api/` | Server-side requests to TMDB. |
| `app/utils/` | Catalogue, database and application utilities. |
| `docs/database/` | Database migrations and security rehearsal scripts. |

Catalogue requests go through Next.js API handlers, which keep the TMDB token on the server. Most public catalogue requests use a one-hour revalidation interval to reduce repeated requests to TMDB. Personal data is retrieved directly from Supabase using the current user's session and the database's access policies, rather than through the shared catalogue cache.

Movie and TV identifiers can overlap in TMDB, so both the numeric ID and media type are used to identify titles throughout the application. The database uses this combination for catalogue relationships and prevents duplicate personal entries and reviews.

Row Level Security restricts profiles, watchlists, favourites and viewing history to their owners. Community reviews are public, but only their authors can create, edit or delete their own reviews. Database constraints and column-level permissions provide additional protection beyond the interface's validation.

## Validation

The following commands were used throughout the final review:

```bash
npx tsc --noEmit
npm run lint
npm run build
npm audit --omit=dev
```

The final local production build completed successfully, and all 18 production integration checks passed. The production dependency audit reported zero known vulnerabilities at the time of testing. The team also tested individual features, mobile-width layouts, account switching and recovery from failed network and database requests.

To run the production build locally:

```bash
npm run build
npm run start
```

## Project scope and limitations

The main goal was to deliver a reliable personal movie and television tracker. Shared watchlists were considered in the original proposal but deferred because they require additional ownership, visibility and collaboration rules. The personal watchlist and other core features were prioritized instead.

The current version has a few known limitations:

- Title searches combined with a genre filter apply that filter to the retrieved result page. Other pages may still contain matching titles.
- Large watchlists require metadata for all saved entries to support searching and filtering across the entire list.
- Marking a watchlist entry watched involves two database operations. If removal fails after viewing history is saved, the application reports the partial failure and allows the user to retry.
- Television trailers, individual episode tracking, shared watchlists and account deletion are outside the implemented scope.

Qued is an academic project, not a public production service. Further work would include broader authorization testing, registration improvements, API rate limiting and optimizations for larger collections.

## Credits

Developed as a group project for SAIT's CPRG306 — Web Development 2 course.

Movie and television data and imagery are provided by [The Movie Database (TMDB)](https://www.themoviedb.org/).

This product uses the TMDB API but is not endorsed or certified by TMDB.
