# Application architecture

Qued separates the user interface, external catalogue requests and persistent user data. The diagrams below show how those parts work together in the current application. For details about constraints, permissions and migration history, see [Database integration and access control](database/database-integration.md).

## Application structure and data flow

```mermaid
flowchart TD
    U[User] --> UI[React interface and Tailwind CSS]
    subgraph Next[Next.js application]
        UI
        API[Server-side catalogue API handlers]
        CALLBACK[Email confirmation callback]
    end
    subgraph SB[Supabase]
        AUTH[Auth and session management]
        REST[Data API]
        DB[(PostgreSQL tables)]
        AUTH -->|New user triggers| DB
        REST -->|Role grants and RLS| DB
    end
    TMDB[TMDB API]
    UI <-->|Catalogue requests and results| API
    API <-->|Server-only TMDB token| TMDB
    UI <-->|Sign in and session| AUTH
    U -->|Email confirmation link| CALLBACK
    CALLBACK <-->|Exchange code for session| AUTH
    UI <-->|Publishable key and user session| REST
```

Catalogue information travels through Next.js API handlers, so the TMDB access token is not exposed to the browser. Most catalogue handlers use a one-hour revalidation interval for upstream requests. Artwork is displayed using TMDB image URLs and Next.js image components.

Personal information follows a different path. The browser uses the Supabase client with its publishable key and the user's authenticated session. The database applies role permissions, Row Level Security and constraints to those requests. Signed-out visitors can browse the catalogue and read public reviews, but cannot access private collections.

## Database relationships

```mermaid
erDiagram
    AUTH_USERS ||--o| ACCOUNT : identifies
    ACCOUNT ||--o{ REVIEWS : writes
    ACCOUNT ||--o{ WATCHLIST : owns
    ACCOUNT ||--o{ FAVOURITES : owns
    ACCOUNT ||--o{ VIEWING_HISTORY : owns
    TMDBID ||--o{ REVIEWS : references
    TMDBID ||--o{ WATCHLIST : references
    TMDBID ||--o{ FAVOURITES : references
    TMDBID ||--o{ VIEWING_HISTORY : references

    AUTH_USERS {
        uuid id PK
    }
    ACCOUNT {
        uuid id PK, FK
        text display_name
        text username "Optional; unique ignoring case"
        text biography
    }
    TMDBID {
        uuid uuid PK
        numeric TMDBID "Composite unique key with media_type"
        text media_type "movie or tv"
    }
    REVIEWS {
        uuid id PK
        uuid user_id FK
        numeric TMDBID FK
        text media_type FK
        real review_score
        text review_text "Optional"
        timestamptz created_at
    }
    WATCHLIST {
        numeric TMDBID PK, FK
        uuid user_id PK, FK
        numeric list_placement
        text media_type PK, FK
    }
    FAVOURITES {
        uuid user_id PK, FK
        numeric TMDBID PK, FK
        text media_type PK, FK
        timestamptz created_at
    }
    VIEWING_HISTORY {
        uuid user_id PK, FK
        numeric TMDBID PK, FK
        text media_type PK, FK
        timestamptz watched_at
    }
```

The diagram uses uppercase entity names for readability; `AUTH_USERS` represents `auth.users`, and the remaining entities represent the six application tables in the `public` schema. Only the relevant Auth identifier is shown, not the complete Supabase Auth schema.

A single Auth user can have at most one matching account, with provisioning triggers intended to create that account automatically. Each account can have multiple records in each personal collection and multiple reviews. Every review or collection entry belongs to exactly one account and references exactly one catalogue title.

The `TMDBID` and `media_type` fields form a composite unique key in the catalogue table, and together form the foreign key to that table in each dependent record. This prevents a movie from being confused with a television show that happens to have the same numeric ID. Reviews also have a unique constraint on `(user_id, TMDBID, media_type)`. The username uniqueness rule is enforced through an index on `lower(username)`, not an ordinary case-sensitive unique constraint.

## Authentication and authorization flow

```mermaid
flowchart TD
    START[Open Qued] --> SESSION{Signed in?}
    SESSION -->|No| GUEST[Guest browsing and public reviews]
    GUEST --> LOGIN[Sign in with email and password]
    LOGIN --> AUTH{Supabase Auth accepts credentials?}
    AUTH -->|No| ERROR[Display sign-in error]
    ERROR --> LOGIN
    AUTH -->|Yes| REQUEST[Request personal records using user session]
    SESSION -->|Yes| REQUEST
    REQUEST --> ROLE{Required table and column grants?}
    ROLE -->|No| DENIED[Reject unauthorized operation]
    ROLE -->|Yes| RLS{Row Level Security allows operation?}
    RLS -->|No| FILTER[Filter inaccessible rows or reject write]
    RLS -->|Yes| WRITE{Writing records?}
    WRITE -->|No| RESULT[Return permitted records]
    WRITE -->|Yes| VALID{Database constraints satisfied?}
    VALID -->|No| INVALID[Reject invalid data]
    VALID -->|Yes| SAVE[Save authorized change]
```

The interface checks whether a user is signed in before displaying private functionality. This is a usability measure, not the application's security boundary. Supabase enforces authorization independently of the frontend, using the authenticated identity and database policies. For example, the watchlist SELECT policy only returns rows whose `user_id` matches `auth.uid()`.

Unauthorized reads can return no rows, and unauthorized updates or deletes can affect zero rows rather than returning an explicit permission error. Inserts that violate ownership checks are rejected. Database constraints separately protect the integrity of permitted writes.

The diagrams describe the intended access model confirmed by the hosted configuration audit. Application-level account isolation and review ownership were tested; separate direct Data API authorization testing remains a documented limitation.
