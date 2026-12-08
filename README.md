# NYX Tournament Frontend

The React frontend for the NYX Tournament platform. It provides public
tournament browsing and player workflows alongside a role-protected admin
dashboard.

## Technology

- React 19
- React Router 7
- Vite 8
- Material UI icons
- Lottie React loading animations
- ESLint

## Requirements

- Node.js 24
- npm

## Configure and run locally

1. Install the locked dependencies:

   ```sh
   npm ci
   ```

2. Create a local `.env.local` file and set the backend API base URL:

   ```env
   VITE_API_BASE_URL=https://your-backend-host.example/api
   ```

   Replace the example host with the backend API base URL. Vite exposes this
   variable to the frontend build, so do not put credentials or private keys
   in it. Local environment files are ignored by Git.

3. Start the development server:

   ```sh
   npm run dev
   ```

Vite prints the local URL when the server starts.

## Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run lint` | Run ESLint across the project |
| `npm run build` | Create the production build in `dist/` |
| `npm run preview` | Preview an existing production build locally |

## Application features

### Public and player experience

- Browse published tournaments, categories, schedules, and public leaderboards.
- View tournament details, event categories, published draws, match results,
  and bracket information.
- On `/matches`, view each published match's round, participants, status,
  completed game scores, and any admin-set date, time, and location. Matches
  without a schedule are labeled accordingly.
- Register and verify an account, sign in, and request a password reset.
- Manage a player profile, identity documents, tournament enrollment, payment
  submissions, and partner invitations.
- Use the notification bell, unread badge, recent-notification dropdown, and
  notification center.

### Admin dashboard

- Create, edit, publish, and manage tournaments and categories.
- On `/admin/enrollments`, browse registrations by pending, confirmed,
  rejected, cancelled, or waitlisted status, and browse payments by submitted,
  paid, or rejected status.
- On `/admin/players`, see the total player count and global Pending, Active,
  and Rejected identity-review counts.
- Create and manage draws, assign bracket positions, schedule matches, and
  enter match results. Use `/admin/match-scheduling` for a dedicated
  schedule/reschedule view and `/admin/live-matches` to monitor matches marked
  playing.
- Review player details, tournament rankings, payment settings, and
  notifications.

Player-only pages and operations are guarded separately from admin routes.
Public tournament browsing does not grant player privileges.

## Main routes

| Area | Routes |
| --- | --- |
| Public | `/`, `/tournaments`, `/tournament-details/:id`, `/matches`, `/leaderboard` |
| Account | `/register`, `/register/account`, `/register/verify`, `/login`, `/forgot-password` |
| Player | `/profile`, `/enroll`, `/notifications` |
| Admin | `/admin/tournament`, `/admin/enrollments`, `/admin/matches`, `/admin/match-scheduling`, `/admin/live-matches`, `/admin/players`, `/admin/ranking`, `/admin/settings`, `/admin/notifications` |

## Project layout

```text
src/
  app/                 Application entry, providers, and route definitions
  core/api/            Shared API client and API asset URL helpers
  features/
    auth/              Authentication, account verification, password reset
    tournaments/       Public browsing and admin tournament management
    registrations/     Player enrollment and admin enrollment review
    matches/           Public matches, admin draw management, scheduling, and live-match monitoring
    draws/             Tournament detail match schedule and public draw
    players/           Player profile, directory, and admin player details
    rankings/          Public leaderboards and admin ranking tools
    payments/          Payment settings and support APIs
    notifications/     Bell, unread count, dropdown, and notification page
    ageGroups/         Age-group API
  layouts/             Public navigation and admin dashboard layout
  assets/              Local images and other static assets
public/                Static files copied into the production build
.github/workflows/     GitHub Actions build and deployment workflow
```

### Useful implementation locations

- Admin match result dialog and score validation:
  `src/features/matches/pages/MatchesPage.jsx`
- Public match browsing and bracket view:
  `src/features/matches/pages/PublicMatchesPage.jsx`
- Match schedule shown on tournament details:
  `src/features/draws/pages/BracketsPage.jsx`
- Public tournament detail tabs:
  `src/features/tournaments/pages/PublicTournamentDetailsPage.jsx`
- Notification API and UI:
  `src/features/notifications/`

### Shared loading animation

The frontend loads the badminton Lottie animation from
`src/assets/loading-style.json` through `src/core/components/NyxLoading.jsx`.
Use `NyxLoading` for page and content loading states so loading screens remain
consistent across public and admin areas.

The admin result dialog uses the selected draw's
`configuration.scoringRules` for points-to-win, winning margin, maximum
points, and games-to-win. Client-side validation follows those rules before
sending match results.

The public `/matches` page loads the selected category's published draw from
the public draw API and displays match results and manual schedule details.
The bracket view reuses this draw data.

## Deployment

`.github/workflows/deploy.yml` builds and deploys when code is pushed to
`main`; it can also be started manually from GitHub Actions. The workflow
installs Node.js 24, runs `npm ci` and `npm run build`, then transfers `dist/`
to the configured Namecheap server over SSH.

Configure these repository secrets in GitHub Actions before deploying:

- `NAMECHEAP_SSH_KEY`
- `NAMECHEAP_KNOWN_HOSTS`
- `NAMECHEAP_HOST`
- `NAMECHEAP_USER`
- `NAMECHEAP_DEPLOY_PATH`
- `NAMECHEAP_PORT` (optional; defaults to SSH port 22)

The deployment does not use `rsync --delete`. After transferring the build, it
prepends an idempotent React-route fallback to the server's `.htaccess` while
preserving its existing rules and other hosting files. The fallback serves
`index.html` for client-side routes, but leaves API requests and existing files
and directories untouched.
