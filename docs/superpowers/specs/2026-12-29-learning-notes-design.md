# Learning Notes — Design

Date: 2026-12-29
Scope: add a private-by-default, publishable Markdown notebook to the `/learning` section of the blog (`blog-source/`).

## Goals

- Write daily-log style notes in a Markdown editor (split view: source left, live preview right).
- Only the site owner can create, edit, delete, or see private notes.
- Each note has a publish switch; published notes appear on the public Learning page.
- Notes are saved with creation and modification timestamps and listed by date.

## Non-goals

Tags, search, image upload, enforcing one note per day.

## Constraints

- The site is a static Next.js export on GitHub Pages (`output: 'export'`), so there is no server code and no usable IP check. Notes are loaded in the browser from a hosted backend.
- Notes are not generated at build time, so they are not indexed by search engines and need no redeploy to publish.

## Architecture

Backend: Supabase (Postgres + Auth) with GitHub login.

Table `notes`:

| column | type | notes |
|---|---|---|
| id | uuid, primary key | generated |
| title | text | defaults to the current date |
| body | text | Markdown |
| published | boolean | default false |
| created_at | timestamptz | default now() |
| updated_at | timestamptz | updated on every save |

Row-level security (enforced by the database, not by hiding UI):

- Anyone (anon) can `select` rows where `published = true`.
- Only the owner's Supabase user id (UUID from Authentication → Users after the first login; never user_metadata, which users can edit) can `select`, `insert`, `update`, `delete` all rows.
- New-user signups are disabled in Supabase, so no other account can exist.
- The anon key shipped to the browser is public by design; security rests on the rules above.

## Components

- `lib/supabase.ts` — creates the client from `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`; returns null when unconfigured.
- `lib/notes.ts` — list, get, create, update, delete, set published. Pages and components never query the database directly.
- `components/NoteEditor.tsx` — split-pane editor with debounced autosave and a saved/unsaved indicator.
- `components/MarkdownView.tsx` — renders Markdown (code blocks, tables); shared by public view and the editor preview.
- `app/learning/page.tsx` — note list. Visitors see published notes by date, newest first. The owner, when signed in, also sees private notes, a "New note" button and a publish toggle. A small "Sign in" link sits at the bottom.
- `app/learning/note/page.tsx` — view or edit one note, id passed as `?id=` because notes cannot be pre-generated in a static export.

## Flows

Sign in: "Sign in" redirects to GitHub OAuth, returns with a Supabase session; the UI treats the session user as owner only if their id matches. Sign-out button is in the editor header.

Autosave: saves a few seconds after typing stops. On failure (offline, expired session) the editor shows "Unsaved", keeps the content, and retries; an expired session prompts re-login. Leaving the page with unsaved changes triggers the browser's leave confirmation.

Public load failure: the Learning page shows "Notes are temporarily unavailable"; the rest of the site is unaffected.

Unconfigured Supabase (e.g. no env vars locally): Learning shows the existing placeholder instead of erroring.

## Testing

- `lib/notes.ts` tested against a mocked Supabase client: CRUD and publish toggle.
- `NoteEditor` tested for autosave and the "Unsaved" state on failure.
- A SQL file with the table and RLS policies, plus manual verification steps: as anon, private notes must not be readable and writes must be rejected. Real permissions can only be verified against the owner's Supabase project.

## Owner setup (manual)

1. Create a free Supabase project and run the provided SQL.
2. Create a GitHub OAuth App and enable GitHub login in Supabase; disable new signups.
3. Put the project URL and anon key into `blog-source/.env.local` (and the build environment for deploys).
4. Put the owner's Supabase user id (UUID from Authentication → Users after the first login; never user_metadata, which users can edit) into the RLS policies.
