# Community Q&A App

A community question-and-answer / knowledge base app.

**Stack:** Express 5 + PostgreSQL (Prisma 7) API in [`server/`](server/), React (Vite) in [`client/`](client/).

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) 20.19 or newer (developed on 24)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) for the local PostgreSQL database (or any PostgreSQL 15+ you already have)
- Git, and optionally [Postman](https://www.postman.com/downloads/)

### 1. Clone and install

```bash
git clone https://github.com/Muhammad-Mouid-Ali/Community-Q-A-App.git
cd Community-Q-A-App/server
npm install          # also runs `prisma generate`
```

### 2. Start PostgreSQL in Docker

Pick your own password in place of `choose-a-password`:

```bash
docker run -d --name community-qa-postgres --restart unless-stopped \
  -e POSTGRES_USER=community_qa \
  -e POSTGRES_PASSWORD=choose-a-password \
  -e POSTGRES_DB=community_qa \
  -p 5433:5432 \
  -v community-qa-pgdata:/var/lib/postgresql/data \
  postgres:17
```

It listens on port **5433** so it doesn't clash with any other Postgres on 5432. On Windows PowerShell, put the command on one line (or replace each `\` with a backtick `` ` ``).

### 3. Configure the server

Copy the example env file and fill it in:

```bash
cp .env.example .env      # PowerShell: Copy-Item .env.example .env
```

| Variable | What to put there |
|---|---|
| `DATABASE_URL` | `postgresql://community_qa:choose-a-password@localhost:5433/community_qa?schema=public` |
| `JWT_SECRET` | A long random string. Generate one with `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"` |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |
| `PORT` | `5000` |
| `SUPERADMIN_EMAIL`, `SUPERADMIN_USERNAME`, `SUPERADMIN_PASSWORD` | The superadmin account the seed creates (username lowercase; password 12+ characters) |
| `SEED_SAMPLE_PASSWORD` | Password for the sample users (`alice`, `bob`, `carol`, admin `dave`, all `@example.com`) |

`.env` is gitignored; never commit it.

### 4. Create the tables and seed data

```bash
npx prisma migrate dev    # applies prisma/migrations to the database
npx prisma db seed        # creates the superadmin + sample data (dev only, safe to re-run)
```

Shortcuts: `npm run db:migrate`, `npm run db:seed`, `npm run db:studio` (browse the data in Prisma Studio).

### 5. Run the API

```bash
npm run dev               # nodemon, restarts on file changes
```

- Health check: <http://localhost:5000/health>
- **API docs (Swagger UI): <http://localhost:5000/api-docs>** — click **Authorize** and paste a JWT to call protected endpoints
- Raw OpenAPI JSON: <http://localhost:5000/api-docs.json>

### 6. Run the client

In a second terminal:

```bash
cd client
npm install
npm run dev               # Vite prints the local URL, usually http://localhost:5173
```

### 7. Postman

1. In Postman, **Import** both files from [`server/postman/`](server/postman/):
   - `Community-QA.postman_collection.json`
   - `Community-QA.local.postman_environment.json`
2. Select the **Community Q&A - Local** environment (top right).
3. Variables:
   - `baseUrl`: `http://localhost:5000`
   - `token`: sent as `Authorization: Bearer {{token}}` on every request. The **Login** request saves it automatically once auth is built; you can also paste a JWT in by hand.
   - `samplePassword`: set it to your `SEED_SAMPLE_PASSWORD` to log in as the sample users.

You can also import `http://localhost:5000/api-docs.json` into Postman to get a request for every documented endpoint.

## Database Schema

PostgreSQL, managed with Prisma 7. The source of truth is [`server/prisma/schema.prisma`](server/prisma/schema.prisma); the SQL that actually built the database is in [`server/prisma/migrations/`](server/prisma/migrations/). Every foreign key, unique constraint, index and check below exists **in the database itself**, not just in application code.

### Entity–relationship diagram

```mermaid
erDiagram
    users ||--o{ posts : writes
    users ||--o{ comments : writes
    users ||--o{ votes : casts
    users ||--o{ notifications : "receives (recipient)"
    users |o--o{ notifications : "triggers (actor)"
    posts ||--o{ comments : has
    posts ||--o{ votes : receives
    posts ||--o{ post_tags : "tagged with"
    tags  ||--o{ post_tags : "applied to"
    comments |o--o{ comments : "replies (parent_id)"
    comments ||--o{ votes : receives
    posts |o--o{ notifications : about
    comments |o--o{ notifications : about

    users {
        int id PK
        varchar username UK "lowercase a-z 0-9 _ (3-30)"
        varchar email UK "stored lowercase"
        varchar password_hash "bcrypt"
        role role "user | admin | superadmin"
        varchar bio "nullable"
        varchar avatar_url "profile picture, nullable"
        timestamptz created_at
        timestamptz updated_at
    }
    posts {
        int id PK
        int author_id FK
        varchar title "max 200, not blank"
        text content "Markdown, not blank"
        varchar cover_image_url "nullable"
        timestamptz created_at
        timestamptz updated_at
    }
    comments {
        int id PK
        int post_id FK
        int author_id FK
        int parent_id FK "null = top-level, else reply"
        text content "Markdown, not blank"
        timestamptz created_at
        timestamptz updated_at
    }
    votes {
        int id PK
        int user_id FK
        int post_id FK "exactly one of post_id"
        int comment_id FK "or comment_id is set"
        smallint value "+1 or -1"
        timestamptz created_at
        timestamptz updated_at
    }
    tags {
        int id PK
        varchar name UK "lowercase, e.g. node.js"
        timestamptz created_at
    }
    post_tags {
        int post_id PK,FK
        int tag_id PK,FK
    }
    notifications {
        int id PK
        int recipient_id FK
        int actor_id FK "nullable"
        notification_type type "post_comment | comment_reply | role_change"
        int post_id FK "nullable"
        int comment_id FK "nullable"
        boolean is_read
        timestamptz created_at
    }
```

### Tables

| Table | Purpose | Key rules |
|---|---|---|
| `users` | Accounts and roles | `username` and `email` unique; both lowercase (CHECK), so uniqueness is case-insensitive. Roles: `user`, `admin`, `superadmin`. The superadmin is created by the seed, never through signup. |
| `posts` | Questions / articles, written in Markdown, optional cover image | Title and content cannot be blank. Trigram indexes on `title` and `content` for keyword search. |
| `comments` | Comments **and** threaded replies | `parent_id` is null for a top-level comment, or the id of the comment being replied to. A composite FK `(parent_id, post_id) → comments(id, post_id)` guarantees a reply is on the same post as its parent. |
| `votes` | Up/down votes on posts and comments | One vote per user per post and per user per comment (unique). `value` is `+1` or `-1`. Exactly one of `post_id` / `comment_id` is set. Score = `SUM(value)`. |
| `tags` | Tag names | Unique, lowercase, e.g. `react`, `node.js`, `c#`. |
| `post_tags` | Many-to-many join between posts and tags | Primary key `(post_id, tag_id)`, so a tag can't be added to a post twice. |
| `notifications` | "Someone commented on your post / replied to your comment / changed your role" | Indexed for "my unread, newest first". `actor_id` can't equal `recipient_id` (no self-notifications). |

### What happens on delete

| Deleted | Also deleted (cascade) | Set to null |
|---|---|---|
| a user | their posts, comments, votes, and notifications they received | `actor_id` on notifications they triggered |
| a post | its comments (and their replies), votes, post_tags, notifications | — |
| a comment | its replies (recursively), votes on it, notifications about it | — |
| a tag | its post_tags rows (the posts stay) | — |

### Constraints at a glance

- **Foreign keys** on every relation, with the cascades above.
- **Unique:** `users.username`, `users.email`, `tags.name`, `votes(user_id, post_id)`, `votes(user_id, comment_id)`, `post_tags(post_id, tag_id)`, `comments(id, post_id)` (target of the reply FK).
- **CHECK** (added by hand in the init migration, since Prisma's schema language can't declare them): lowercase email; username format; tag format; non-blank post title, post content and comment content; a comment can't be its own parent; vote value is ±1; a vote targets exactly one item; no self-notification.
- **Indexes:** every foreign key column, `posts.created_at DESC` (newest feed), `comments(post_id, created_at)` (a post's thread in order), `notifications(recipient_id, is_read, created_at DESC)` (unread inbox), `users.role` (list admins), and GIN trigram indexes on `posts.title` / `posts.content` (fast `ILIKE '%keyword%'` search, via the `pg_trgm` extension).

### Rules enforced in the app, not the database

- Signup never sets `role`; only the superadmin promotes or demotes admins.
- There is exactly one superadmin (the seeded one).
- Lowercase `email` and `username` before saving (the database rejects anything else).
- Users can't vote on their own posts or comments.
- Markdown is sanitized when rendered on the client.

### Working with the database

From `server/`:

```bash
npx prisma migrate dev --name <change>   # after editing schema.prisma
npx prisma generate                      # regenerate the client
npx prisma db seed                       # superadmin + sample data (dev only)
npx prisma studio                        # browse the data
```

Seed settings (`SUPERADMIN_*`, `SEED_SAMPLE_PASSWORD`) live in `server/.env`; see `server/.env.example`.
