# Database integration and access control

## Overview

Qued uses Supabase for authentication and persistent data storage. PostgreSQL was a good fit for the application because accounts, reviews, watchlists and viewing history have clearly defined relationships that can be managed through primary keys, foreign keys and database constraints.

The original database contained four application tables. As development progressed, the schema was expanded to support both movies and television shows, stronger ownership restrictions, favourites and viewing history.

Both database migrations have been applied to the group's hosted Supabase project, and the resulting schema was reviewed on December 11, 2026.

## Database structure

The application uses six public database tables alongside Supabase's authentication system.

| Table | Purpose | Primary key |
| --- | --- | --- |
| `account` | Stores personal profile information. | `id` |
| `TMDBID` | Stores references to movies and television shows. | `uuid` |
| `reviews` | Stores user ratings and optional written reviews. | `id` |
| `watchlist` | Stores titles users intend to watch. | `TMDBID`, `media_type`, `user_id` |
| `favourites` | Stores titles users have marked as favourites. | `user_id`, `TMDBID`, `media_type` |
| `viewing_history` | Stores titles users have marked as watched. | `user_id`, `TMDBID`, `media_type` |

Each account is connected to a Supabase Auth user through the same UUID. Reviews, watchlist entries, favourites and viewing history reference the account that owns them.

### Catalogue identity

One of the more important changes to the original database was introducing `media_type` alongside the TMDB identifier.

Movie and television identifiers are not guaranteed to be unique across both categories. A movie and a television show can have the same numeric identifier, so relying on that identifier alone could associate user data with the wrong title.

The database uses a unique combination of `TMDBID` and `media_type` to identify catalogue entries. Reviews and personal collections reference this combination through composite foreign keys.

The catalogue table stores title references rather than duplicating all the information provided by TMDB. Metadata such as titles, posters, descriptions and genres is retrieved through the application's API handlers when needed.

### Foreign key relationships

Foreign keys prevent records from referencing accounts or catalogue entries that do not exist.

| Relationship | Deletion behaviour |
| --- | --- |
| Auth user to account | Restrict |
| Account to reviews | Restrict |
| Account to watchlist | Cascade |
| Account to favourites | Cascade |
| Account to viewing history | Cascade |
| Catalogue to referencing records | Restrict |

Restricting catalogue deletion prevents a title from being removed while it is referenced by user data.

Account deletion is not currently supported by the application. Implementing it would require additional handling of the existing foreign key relationships.

## Authentication and account provisioning

Supabase Auth manages registration, email confirmation, sign-in and user sessions. Authentication credentials are managed separately from the application's account table.

Database triggers automatically create an account record when a new Auth user is registered. Existing Auth users were also given matching account records during the initial migration.

The frontend retrieves the account using the authenticated user's UUID. Users can update their display name, username and biography, but cannot directly create or delete account records through the Data API.

Keeping authentication and profile information separate allows Supabase to manage credentials while the application maintains its own profile functionality.

## Row Level Security

Row Level Security (RLS) is enabled on all six application tables. Policies determine which records a user can access based on their authenticated identity.

| Table | Guest access | Authenticated access |
| --- | --- | --- |
| `account` | None | Read and edit own profile |
| `TMDBID` | Read | Read and register titles |
| `reviews` | Read | Read all reviews; create, edit and delete own reviews |
| `watchlist` | None | Manage own entries |
| `favourites` | None | Read, add and remove own entries |
| `viewing_history` | None | Read, add and remove own entries |

For example, watchlist ownership is enforced using the following policy:

```sql
CREATE POLICY watchlist_read_own
ON public.watchlist
FOR SELECT TO authenticated
USING ((SELECT auth.uid()) = user_id);
```

This compares the authenticated user's UUID with the owner of the database record. Even if someone bypasses the interface and submits a request directly to Supabase, the database policies still apply.

Community reviews are intentionally public. Review ownership is enforced for write operations, allowing users to read other people's reviews without being able to modify them.

### Column-level permissions

In addition to controlling which rows users can access, the database restricts which fields they can modify.

| Table | Editable columns |
| --- | --- |
| `account` | `display_name`, `username`, `biography` |
| `reviews` | `review_score`, `review_text` |
| `watchlist` | `list_placement` |
| `TMDBID` | None |
| `favourites` | None |
| `viewing_history` | None |

These restrictions prevent users from changing protected information such as record ownership, catalogue identifiers and database-generated timestamps.

Favourites and viewing history are managed by inserting or deleting records rather than updating existing ones.

## Data validation and constraints

The application validates user input before sending it to Supabase. Database constraints provide an additional layer of validation so that data integrity does not depend entirely on the frontend.

| Field or record | Database requirement |
| --- | --- |
| Display name | Between 2 and 40 characters after trimming |
| Username | Optional; 3–24 letters, numbers or underscores when provided |
| Username uniqueness | Case-insensitive |
| Biography | Maximum 300 characters |
| Review score | Between 0.5 and 5 in half-star increments |
| Review text | Optional; maximum 1,000 characters |
| Media type | Movie or TV |
| TMDB identifier | Positive integer within JavaScript's safe integer range |
| Watchlist placement | Positive integer within JavaScript's safe integer range |
| Reviews | One review per account and title |
| Personal collections | One entry per account and title in each collection |

Review IDs and creation timestamps are generated by the database. Favourites and viewing history also receive database-generated timestamps.

## Application integration

### Catalogue registration

Catalogue entries are registered when an authenticated user saves a title or submits a review. Public browsing does not require writing catalogue records to Supabase.

The shared `registerTitle` utility attempts to insert the TMDB identifier and media type. If the title already exists, the duplicate-key error is treated as a successful registration. Other database errors stop the save operation.

This allows multiple users to reference the same catalogue entry without creating unnecessary duplicate records.

### Reviews

Reviews contain the author's account identifier, catalogue reference, rating and optional written text.

When a user edits a review, only the rating and written text are updated. The original review identifier, ownership and creation timestamp are preserved.

The profile retrieves rating statistics separately from review history. This allows statistics to include all retrieved reviews while limiting metadata requests to the reviews currently being displayed.

### Personal watchlist

Watchlist records contain the account identifier, catalogue reference and queue placement.

New entries are appended after the highest existing queue position. The composite primary key prevents users from saving the same title more than once.

Users can search, filter and change how their watchlist is displayed without changing ownership or catalogue information.

### Favourites and viewing history

Favourites, viewing history and watchlist entries are stored independently. A user can favourite a title without marking it watched, or keep a previously watched title in their watchlist for a future rewatch.

Marking an entry watched directly from the watchlist first saves it to viewing history and then removes it from the queue. If the second operation fails, the application preserves the viewing history record and allows the user to retry.

### API credentials

The Supabase project URL and publishable key are available to the browser. Access to personal records is controlled by the authenticated session, database permissions and RLS policies.

The TMDB read access token remains on the server and is used through Next.js API handlers.

Administrative Supabase credentials are not required by the frontend. Local environment configuration is excluded from version control.

## Database migration files

The repository contains the following SQL files:

| File | Purpose |
| --- | --- |
| `account-review-watchlist-schema.sql` | Extends the original schema with composite catalogue identity, account provisioning, constraints and ownership policies. |
| `schema-security-rehearsal.sql` | Provides rollback-only tests for the initial migration. |
| `favourites-viewing-history-schema.sql` | Adds favourites and viewing history with ownership restrictions. |
| `favourites-viewing-history-rehearsal.sql` | Provides rollback-only tests for the personal library migration. |

These scripts document the changes made to the original database. They are not intended to be rerun against the existing hosted project or used as a complete installation script for a blank database.

The rehearsal scripts are designed for disposable databases in the appropriate pre-migration state.

## Database verification

As part of the final project review, a read-only audit was performed against the hosted Supabase database on December 11, 2026.

| Verification | Result |
| --- | --- |
| Application tables present | 6 of 6 |
| Tables with RLS enabled | 6 of 6 |
| Expected RLS policies present | 18 of 18 |
| Validated database constraints | 27 of 27 |
| Database indexes present | 15 |
| Auth users missing account records | 0 |
| Accounts missing Auth users | 0 |
| Anonymous table and column permissions | Match intended design |
| Authenticated table and column permissions | Match intended design |

Application testing also covered registration, sign-in, account switching, private collection isolation, review ownership and profile persistence.

The hosted configuration was verified, but a separate set of direct Data API authorization tests was not completed. Application-level testing and schema inspection provide useful evidence of the security design, but do not replace comprehensive direct authorization testing.

## Known limitations and future improvements

The hosted database retains an original account provisioning trigger alongside the newer trigger. The original trigger generates profile information from the user's email address, which can conflict with username format or uniqueness constraints.

Removing the original trigger was considered during the final review but deferred to avoid unnecessary changes to the shared database before submission. An existing account will be provided for project evaluation.

Other areas for future improvement include:

- Public reviews currently expose author UUIDs without exposing private profile records. A dedicated public profile design could provide more appropriate author information.
- Catalogue registration validates identifiers but does not independently confirm their existence in TMDB at the database level.
- Moving a title from the watchlist to viewing history uses two separate database operations. A database transaction could make this operation atomic.
- Larger collections could benefit from database-side rating aggregation and more efficient metadata retrieval.
- Shared watchlists would require additional tables and policies to manage membership, visibility and editing permissions.

The database was designed around the requirements of the personal tracking application. Further production-level security and scalability improvements would be appropriate if Qued were developed beyond the scope of the course project.