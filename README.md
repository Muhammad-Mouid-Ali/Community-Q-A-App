# Community Q&A App

A community question-and-answer / knowledge base app.

**Live website:** https://community-q-a-app.vercel.app/

**Stack:** Express 5 + PostgreSQL (Prisma 7) API in [`server/`](server/), React 19 (Vite) + Ant Design 6 in [`client/`](client/). See [Frontend](#frontend) for what the app does.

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
| `NODE_ENV` (optional) | Leave unset for normal use. `development` adds the stack trace to error responses (handy while debugging); `production` also hides the text of 500 errors. |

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
- **API docs (Swagger UI): <http://localhost:5000/api-docs>** — log in with `POST /api/auth/login`, then click **Authorize** and paste the token to call protected endpoints (see [Logging in as the seeded superadmin](#logging-in-as-the-seeded-superadmin))
- Raw OpenAPI JSON: <http://localhost:5000/api-docs.json>

### 6. Run the client

In a second terminal:

```bash
cd client
npm install
cp .env.example .env      # PowerShell: Copy-Item .env.example .env
npm run dev               # Vite prints the local URL, usually http://localhost:5173
```

`client/.env` has one setting, `VITE_API_URL`: the API's address, `http://localhost:5000` (no trailing slash). Without it the app can't reach the server and Home fails to load. If you change it, restart `npm run dev`, because Vite reads `.env` only at start-up.

Sign in with the seeded users from step 4 (for example `alice@example.com`, or admin `dave@example.com`) or with the superadmin.

### 7. Postman

1. In Postman, **Import** both files from [`server/postman/`](server/postman/):
   - `Community-QA.postman_collection.json`
   - `Community-QA.local.postman_environment.json`
2. Open **Environments > Community Q&A - Local**, fill in these values from `server/.env`, and save:
   - `samplePassword`: your `SEED_SAMPLE_PASSWORD` (the **Login** request logs in as `alice`)
   - `superadminEmail` and `superadminPassword`: your `SUPERADMIN_EMAIL` and `SUPERADMIN_PASSWORD`
   - `baseUrl` is already `http://localhost:5000`.
3. Select **Community Q&A - Local** in the environment dropdown (top right).
4. For the upload requests, set Postman's working directory to the repo's `server/postman` folder (**Settings > General > Working directory**). The test images are in `server/postman/fixtures/`.
5. With the server running, right-click the collection and choose **Run collection** (keep the top-to-bottom order). The **Permissions** folder logs in as bob (user) and dave (admin) too, and checks the permission table below. The **Rate limit** folder is last on purpose: afterwards alice can't create posts or comments for a minute.

**Auth > Login** saves the returned JWT as `token`, which every request sends as `Authorization: Bearer {{token}}`. **Users > Login as superadmin** saves `superadminToken`, which the admin-only requests use. Every request has tests, including the failure cases: no token gives 401, a regular user on an admin route gives 403, a wrong password gives 401, plus 400 / 404 / 409 cases.

You can also import `http://localhost:5000/api-docs.json` into Postman to get a request for every documented endpoint.

## Frontend

The client (`client/`) is a single-page React app built with Vite, Ant Design 6 and React Router. It talks to the API with axios and keeps the JWT in `localStorage`.

| Page | URL | Who | What it does |
|---|---|---|---|
| Home | `/` | Everyone | Newest posts with paging, a tag filter and the header search (both kept in the URL, so they survive reloads and Back). Each card shows the score, comment count, a plain-text excerpt and the cover. |
| Post | `/posts/:id` | Everyone | The post rendered from Markdown (tables, code, images), voting, threaded comments and replies with "Load more", copy link. Edit and delete for the author (and the superadmin). |
| Ask / Edit | `/posts/new`, `/posts/:id/edit` | Logged in | Title, a Markdown editor with toolbar and Preview, up to 5 tags, and an optional cover photo (JPG/PNG/WebP, 2 MB). |
| Notifications | `/notifications` | Logged in | All / Unread tabs, grouped by day, mark one or all as read. The unread count in the menu updates every 30 seconds. |
| Profile | `/profile` | Logged in | Change username, bio and avatar. |
| My posts | `/my-posts` | Logged in | Your own posts (uses `GET /api/posts?author=`). |
| Admin | `/admin/users` | Admin, superadmin | All users with search and role filter. The superadmin can promote users to admin and demote admins. |
| Sign in / Create account | `/login`, `/register` | Visitors | Forms with the same validation rules as the API. After signing in you go back to the page you came from. |

**Screen sizes:** laptop (992 px and up) has the full left menu; tablet (768–991) shows the menu as icons; phone (under 768) swaps it for a bottom tab bar, and the avatar button in the header opens Profile, My posts, Admin and Log out.

**Sessions:** if the token expires or becomes invalid, the app signs you out and asks you to sign in again. If the server is just unreachable you stay signed in. A role change (promote or demote) shows up within 30 seconds, without a reload.

## Deployment

The website (`client/`) runs on **Vercel**. The API (`server/`), the PostgreSQL database and the uploaded images are on **Railway**. Both have a free plan, and local development doesn't change.

### 1. API, database and images on Railway

1. On [railway.com/new](https://railway.com/new) choose **Deploy from GitHub repo** and pick this repository. The first build may fail, because the next steps aren't done yet.
2. In the same project choose **Create > Database > Add PostgreSQL**, then **Create > Bucket**.
3. Open the API service. In **Settings**, set **Root Directory** to `/server` and the **Pre-deploy Command** to `npm run db:deploy`. It creates the tables, the superadmin and the sample data before each new version starts, and is safe to repeat.
4. In the service's **Variables**, add:

   | Variable | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` |
   | `JWT_SECRET` | A new random string, not the local one |
   | `JWT_EXPIRES_IN` | `7d` |
   | `SUPERADMIN_EMAIL`, `SUPERADMIN_USERNAME`, `SUPERADMIN_PASSWORD` | The live superadmin account (password 12+ characters) |
   | `SEED_SAMPLE_PASSWORD` | Optional. Set a strong password to get the sample users and posts; leave it out for an empty site |
   | `BUCKET`, `ENDPOINT`, `REGION`, `ACCESS_KEY_ID`, `SECRET_ACCESS_KEY` | `${{Bucket.BUCKET}}`, `${{Bucket.ENDPOINT}}`, `${{Bucket.REGION}}`, `${{Bucket.ACCESS_KEY_ID}}`, `${{Bucket.SECRET_ACCESS_KEY}}` |

   `Postgres` and `Bucket` are the names shown on Railway's canvas; change them here if yours differ. Railway sets `PORT` itself.
5. Click **Deploy**. When it has finished, go to **Settings > Networking** and click **Generate Domain**. `https://<your-api-domain>/health` should answer `"status": "ok"`.

### 2. Website on Vercel

1. On [vercel.com/new](https://vercel.com/new) import this repository and set **Root Directory** to `client` (framework: Vite).
2. Add the variable `VITE_API_URL` = `https://<your-api-domain>` (no trailing slash) and deploy.

`client/vercel.json` sends every address to `index.html`, so refreshing a page such as `/posts/5` works. If you change `VITE_API_URL`, redeploy, because Vite builds it into the site.

After that, every push to `main` updates both. On Railway's free plan the API sleeps when nobody uses it, so the first request after a break is slower.

## API

All endpoints return JSON. Errors look like `{ "error": { "message": "...", "details": { "field": "..." } } }` (`details` only for per-field problems). The full, always-current reference is the Swagger UI at <http://localhost:5000/api-docs>.

### Auth

| Method | Path | Access | What it does |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Body `{ username, email, password }`. Creates a **user** (any `role` in the body is ignored). `201` with the user; `400` invalid input; `409` username or email taken. |
| `POST` | `/api/auth/login` | Public | Body `{ email, password }`. `200` with `{ token, user }`; `401` "Invalid email or password." (same message whether the email or the password is wrong). |
| `GET` | `/api/auth/me` | Logged in | The user the token belongs to. |

Rules: username 3-30 characters (letters, numbers, `_`), stored lowercase; email stored lowercase; password 8-72 characters with at least one letter and one number, hashed with bcrypt (12 rounds). The JWT carries `{ id, role }` and lasts `JWT_EXPIRES_IN`.

### Users

| Method | Path | Access | What it does |
|---|---|---|---|
| `GET` | `/api/users/me` | Logged in | Your own profile. |
| `PATCH` | `/api/users/me` | Logged in | Change your `username` and/or `bio` (`null` or `""` clears the bio). `409` if the username is taken. |
| `GET` | `/api/users` | Admin, superadmin | Paginated list: `?page=1&limit=10` (limit max 50), optional `?search=` (part of a username or email) and `?role=user\|admin\|superadmin`. Returns `{ data, page, limit, total, totalPages }`. |
| `PATCH` | `/api/users/:id/promote` | Superadmin | User → admin, and sends them a `role_change` notification. |
| `PATCH` | `/api/users/:id/demote` | Superadmin | Admin → user, and sends them a `role_change` notification. |

Promote/demote: you can't change your own role (`403`) or the superadmin's (`403`); an unknown id is `404`; promoting an admin or demoting a user is `409`.

### Posts

| Method | Path | Access | What it does |
|---|---|---|---|
| `GET` | `/api/posts` | Public | Paginated list (`?page`, `?limit`), newest first. `?tag=react` keeps only posts with that tag (case-insensitive). `?search=prisma` keeps only posts whose title or body contains the text, ignoring case (SQL `ILIKE`, sped up by trigram indexes). `?author=alice` keeps only that user's posts (username, case-insensitive; an unknown name gives an empty page). Filters combine with each other and with paging, and `total` counts only the matching posts. |
| `GET` | `/api/posts/:id` | Public | One post. `404` if it doesn't exist. |
| `POST` | `/api/posts` | Logged in | Body `{ title, body, tags? }`. The author is the logged-in user. `201` with the post. |
| `PATCH` | `/api/posts/:id` | Author, superadmin | Change any of `title`, `body`, `tags` (sending `tags` replaces the list). |
| `DELETE` | `/api/posts/:id` | Author, superadmin | `204`. The post's comments, votes, tag links and notifications are deleted with it (database cascade). |

Every post comes back as `{ id, title, body, coverImageUrl, author: { id, username, avatarUrl, role }, tags: [...], score, voteCount, myVote, commentCount, createdAt, updatedAt }` (`myVote`: see [Votes](#votes)). `score` is upvotes minus downvotes; `voteCount` is how many votes were cast. `body` is Markdown.

Rules: title 5-200 characters, body required (Markdown, up to 50,000 characters), at most 5 tags. Tag names are trimmed, lowercased and de-duplicated, may use letters, numbers and `+ # . -` (e.g. `node.js`, `c#`), and are created automatically the first time they're used. Bad input gives `400`; someone else's post gives `403`.

> **Note on permissions:** the **superadmin can edit, delete and change the cover of any post**. This follows the project's role table; section 3 of the spec describes editing as owner-only, and the role table was chosen where the two differ. Admins edit and delete only their own posts, but can delete any comment.

**Rate limit:** creating posts is limited to **10 per minute per user** (counted by user id, or by IP address if there's no user). Request number 11 gets `429` with a message saying when to try again, and every response has `RateLimit` / `RateLimit-Policy` headers showing what's left. Counts are kept in memory, so they reset when the server restarts.

### Uploads

| Method | Path | Access | What it does |
|---|---|---|---|
| `POST` | `/api/users/me/avatar` | Logged in | Your profile picture. Saves `avatarUrl` on your user and returns `{ user }`. |
| `POST` | `/api/posts/:id/cover` | Post author, superadmin | The post's cover image. Saves `coverImageUrl` and returns `{ post }`. |

- Send `multipart/form-data` with the image in the field **`image`**.
- **JPEG, PNG or WebP**, up to **2 MB**. The server checks the file's first bytes too, so a renamed text file is rejected.
- Errors: wrong type `400`, too large `413`, no file `400`, someone else's post `403`, no token `401`.
- Files are saved in `server/uploads/avatars/` and `server/uploads/covers/` (gitignored) with random names, and served at `http://localhost:5000/uploads/...`. The stored URL is relative, e.g. `/uploads/avatars/1734512345-ab12cd34ef56ab78.png`, so the client puts the API address in front.
- On the live server the images are kept in a Railway storage bucket instead (`server/src/utils/imageStorage.js` picks the place). The URLs look the same.
- Uploading a new image deletes the old file, and deleting a post deletes its cover file.

### Tags

| Method | Path | Access | What it does |
|---|---|---|---|
| `GET` | `/api/tags` | Public | Every tag with how many posts use it, most-used first: `{ tags: [{ id, name, postCount }] }`. Feeds the frontend's tag filter. |

Tags are created and linked through the posts endpoints (see above); there's no separate "create tag" call.

### Comments

| Method | Path | Access | What it does |
|---|---|---|---|
| `GET` | `/api/posts/:id/comments` | Public | Paginated (`?page`, `?limit`) **top-level** comments on a post, oldest first. Each has a `replyCount`. `404` if the post doesn't exist. |
| `POST` | `/api/posts/:id/comments` | Logged in | Body `{ body, parentId? }`. Leave out `parentId` for a top-level comment; set it to reply to a comment. `201` with `{ comment }`. |
| `GET` | `/api/comments/:id/replies` | Public | Paginated direct replies to a comment, oldest first. `404` if the comment doesn't exist. |
| `DELETE` | `/api/comments/:id` | Author, admin, superadmin | `204`. All its replies (and their replies) and votes are deleted with it (database cascade). |

Every comment comes back as `{ id, postId, parentId, body, author: { id, username, avatarUrl, role }, score, myVote, replyCount, createdAt, updatedAt }`. `parentId` is `null` for a top-level comment, and `body` is Markdown.

Rules: body required, up to 10,000 characters (`400` if blank or too long). A reply's parent must be a comment **on the same post** (`400` otherwise; the database enforces this too with a composite foreign key). Replies can be nested to any depth. Unknown post `404`; someone else's comment `403`; no token `401`.

**Rate limit:** adding comments is limited to **10 per minute per user**, counted separately from the posts limit, with the same `429` message and headers.

### Votes

| Method | Path | Access | What it does |
|---|---|---|---|
| `POST` | `/api/posts/:id/vote` | Logged in | Body `{ "value": 1 }` (upvote) or `{ "value": -1 }` (downvote). Returns `{ score, voteCount, myVote }`. |
| `POST` | `/api/comments/:id/vote` | Logged in | The same for a comment. |

How a vote works, all in one database transaction:

- **No vote yet:** your vote is added.
- **The same value again:** your vote is removed (`myVote` becomes `0`). Clicking the up arrow twice undoes the upvote.
- **The other value:** your vote is switched (the score moves by 2).

Each user has at most **one vote per post and one per comment**. The database enforces this with unique indexes on `(user_id, post_id)` and `(user_id, comment_id)`, so even two requests at the same instant (a double click) can't create a second row: the loser gets `409` instead of a server error. `value` other than `1` / `-1` is `400`, an unknown post or comment `404`, no token `401`. You can vote on your own posts and comments.

**Your vote in lists:** `GET /api/posts`, `GET /api/posts/:id`, `GET /api/posts/:id/comments` and `GET /api/comments/:id/replies` are public, but if you send a valid token each item has `myVote`: `1`, `-1` or `0` (no vote). Without a token (or with an expired one) `myVote` is `null`. The frontend uses it to highlight the arrows.

### Notifications

Created automatically, in the same database transaction as the action that causes them:

| Type | When | Who gets it |
|---|---|---|
| `post_comment` | Someone comments on your post, or replies to a comment on your post | The post's author |
| `comment_reply` | Someone replies to your comment | The comment's author |
| `role_change` | The superadmin promotes or demotes you | The user whose role changed |

You're never notified about your own actions (the database blocks it with a CHECK too), and nobody gets two notifications for the same comment: if you're both the post's author and the author of the comment being replied to, you get only `comment_reply`.

| Method | Path | Access | What it does |
|---|---|---|---|
| `GET` | `/api/notifications` | Logged in | Your notifications, newest first, paginated (`?page`, `?limit`). `?unread=true` for unread only. Returns `{ data, page, limit, total, totalPages, unreadCount }`. |
| `GET` | `/api/notifications/unread-count` | Logged in | `{ unreadCount }`, for the bell badge. |
| `PATCH` | `/api/notifications/:id/read` | Logged in | Marks one as read. Returns `{ notification, unreadCount }`. Someone else's notification gives `404`, the same as an unknown id. |
| `PATCH` | `/api/notifications/read-all` | Logged in | Marks all yours as read. Returns `{ updated, unreadCount: 0 }`. |

Each notification is `{ id, type, isRead, createdAt, actor: { id, username, avatarUrl }, post: { id, title }, comment: { id, excerpt } }`. `actor` is `null` if that account was deleted; `post` and `comment` are `null` for `role_change`; `excerpt` is the first 100 characters of the comment. Deleting the post or comment deletes its notifications.

### Who can do what

| Action | Visitor | User | Admin | Superadmin |
|---|---|---|---|---|
| Read posts, comments, tags | ✓ | ✓ | ✓ | ✓ |
| Create posts and comments, vote, upload own avatar | | ✓ | ✓ | ✓ |
| Edit / delete own post, delete own comment, change own post's cover | | ✓ | ✓ | ✓ |
| Edit, delete or change the cover of someone else's post | | | | ✓ |
| Delete someone else's comment | | | ✓ | ✓ |
| List users | | | ✓ | ✓ |
| Promote / demote users | | | | ✓ |
| Read or mark someone else's notifications | | | | |

The **Permissions** folder in the Postman collection checks every "someone else's" row for a user, an admin and the superadmin. A refused action gives `403`, except other people's notifications, which give `404` so their ids stay private.

### Sending the token

Protected endpoints need the header `Authorization: Bearer <token>`. A missing, invalid or expired token gives `401`; a valid token with too low a role gives `403`. The role is read fresh from the database on every request, so a promotion or demotion applies immediately.

### Logging in as the seeded superadmin

The seed (`npx prisma db seed`) creates one superadmin from `SUPERADMIN_EMAIL`, `SUPERADMIN_USERNAME` and `SUPERADMIN_PASSWORD` in `server/.env`. To use it:

- **Swagger UI:** open <http://localhost:5000/api-docs>, run `POST /api/auth/login` with `{ "email": "<SUPERADMIN_EMAIL>", "password": "<SUPERADMIN_PASSWORD>" }`, copy the `token` from the response, click **Authorize** and paste it. Every protected endpoint then works as the superadmin.
- **Postman:** fill in `superadminEmail` / `superadminPassword` in the environment and send **Users > Login as superadmin**.
- **curl:**

  ```bash
  curl -X POST http://localhost:5000/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"<SUPERADMIN_EMAIL>","password":"<SUPERADMIN_PASSWORD>"}'
  ```

The sample users `alice`, `bob`, `carol` (users) and `dave` (admin) log in the same way with `<name>@example.com` and your `SEED_SAMPLE_PASSWORD`.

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
- Markdown is rendered on the client with react-markdown, which never turns raw HTML in a post into real HTML, so a post can't inject scripts.

### Working with the database

From `server/`:

```bash
npx prisma migrate dev --name <change>   # after editing schema.prisma
npx prisma generate                      # regenerate the client
npx prisma db seed                       # superadmin + sample data (dev only)
npx prisma studio                        # browse the data
```

Seed settings (`SUPERADMIN_*`, `SEED_SAMPLE_PASSWORD`) live in `server/.env`; see `server/.env.example`.
