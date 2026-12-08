# Community Q&A App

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
