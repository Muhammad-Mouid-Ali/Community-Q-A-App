# AskHive client

The React frontend of the Community Q&A app. Setup, the page list and the API it talks to are in the [main README](../README.md#frontend).

## Run it

```bash
npm install
cp .env.example .env      # PowerShell: Copy-Item .env.example .env
npm run dev               # http://localhost:5173
```

`.env` sets `VITE_API_URL`, the API address (default `http://localhost:5000`). The API must be running too (see the main README).

| Script | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serves the built `dist/` locally |
| `npm run lint` | ESLint (React hooks and Fast Refresh rules) |

## Built with

React 19, Vite, Ant Design 6 (Evergreen theme in `src/theme.js`), React Router, axios, dayjs, react-markdown with remark-gfm.

## Folders

| Folder | What's inside |
|---|---|
| `src/api/` | `client.js`: the axios instance (adds the token, signs you out on an expired session), `errorMessage()`, `fileUrl()` |
| `src/context/` | `AuthContext` (who is logged in, login/register/logout) and `NotificationsContext` (unread count, polled every 30 s) |
| `src/components/` | Layouts (`AppLayout`, `AuthLayout`), route guards (`ProtectedRoute`, `GuestRoute`, `AdminRoute`), and pieces such as `PostCard`, `VoteControl`, `CommentsSection`, `PostForm`, `MarkdownEditor`, `MarkdownView`, `CoverPicker` |
| `src/pages/` | One file per page (Home, Post, Ask, Edit, Notifications, Profile, My posts, Admin users, Login, Register, 404) |
| `src/hooks/` | `useScreen`: laptop / tablet / phone breakpoints |
| `src/utils/` | `markdownToText`: plain-text excerpts for post cards |
| `src/router.jsx` | All routes and which guard protects each one |
