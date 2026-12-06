# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

- Presentation tier decision: Keep API access in the shared frontend client. Route pages render returned data and expose loading, empty, and accessible error states; they do not contain persistence or business rules.
- Logic tier decision: Implement the `/api/*` contract in Express routes/services. Validate request shape and referenced records before writes, return deliberate 4xx responses for invalid or unknown input, and keep calculations out of the presentation tier.
- Data tier decision: Use Mongoose models for persisted users, teams, activities, and workouts, with required fields and references matching the API contract. Keep seed data in the backend seed script and MongoDB as the source of truth.
- Activity tracking approach: Validate `userId` and `teamId` as existing records, persist their references with `type` and `minutes`, and store computed `points` and `occurredAt` on creation.
- Team management approach: Require a name, preserve the submitted name and mascot, and persist members as user references. Return created and listed teams with their member data.
- Leaderboard approach: Aggregate persisted activity points by team, order totals descending, and return `teamName`, `totalPoints`, and sequential 1-based ranks.
- Workout suggestions approach: Find the requested user by email, use their goal and recent activities to choose relevant suggestions with an explanatory reason, and return a deliberate 4xx when no user matches.
- Implementation order: Complete and test data models/seed data first, then API behavior and validation, then frontend rendering and interaction states. Keep each change within its tier and preserve the configured ports and unauthenticated exercise scope.

## Test plan

- `npm run test:data --prefix octofit-tracker/backend` — checks Mongoose model constraints. Latest run: 4 of 5 failed because required user, team, activity, and workout fields are not enforced; the remaining test passed.
- `npm run test:api --prefix octofit-tracker/backend` — checks API contract behavior. Latest run: 4 of 4 failed: invalid activity/team requests returned `501` instead of `400`, the leaderboard was empty, and the first workout suggestion did not match the user's activity pattern.
- `npm test --prefix octofit-tracker/frontend` — checks API-driven content and route states. Latest run: 15 of 15 failed: expected API content and user-specific requests were missing, as were loading, meaningful empty, and accessible error states on the routes.
- `npm run build --prefix octofit-tracker/backend` — TypeScript compile check. Latest run passed; a failure indicates backend type errors.
- `npm run build --prefix octofit-tracker/frontend` — frontend type check and production bundle. Latest run passed; a failure indicates frontend type or bundling errors.

Run the focused tests in data → API → frontend order, then run both builds. A failure identifies a contract gap in that tier; resolve it before relying on downstream-tier results.
