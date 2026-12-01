# NYX Tournament Frontend

React frontend for the NYX Tournament platform, built with Vite.

## Frontend location

- Repository: `kyaw321312ka-del/NYX_Tournament_Frontend`
- Match result dialog: `src/features/matches/pages/MatchesPage.jsx`
- Tournament match schedule and public draw: `src/features/draws/pages/BracketsPage.jsx`

## Requirements

- Node.js 24
- npm

## Local development

Install dependencies and start the Vite development server:

```sh
npm ci
npm run dev
```

Set `VITE_API_BASE_URL` in the local environment to the backend API base URL.
Do not commit environment files or credentials.

## Checks

```sh
npm run lint
npm run build
```

## Match scoring

The admin match result dialog is implemented in
`src/features/matches/pages/MatchesPage.jsx`. Match scoring rules are configured
per tournament category by the backend and included in the published draw
configuration. The dialog and its client-side validation should use the
selected category's draw scoring rules rather than assuming a fixed scoring
format.

## Notifications

Authenticated players and administrators can access notifications from the
dashboard header. The notification bell shows the unread count and a dropdown
with the latest five notifications. The dedicated notification page supports
All and Unread filters, pagination, mark-read actions, and deletion. Opening a
notification marks it as read and navigates to the related tournament,
payment/registration history, or match area when that destination is supported
for the signed-in role.
