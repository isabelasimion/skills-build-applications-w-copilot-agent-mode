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
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; type must be `run`, `cycle`, `walk`, `cardio`, `strength`, `weights`, or `weightlifting`, and minutes must be a positive whole number. `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Each capability page will fetch through the shared API client and render accessible loading, error, empty, and success states.
- Logic tier decision: Keep request validation and capability behavior in explicit service functions; return deliberate 4xx responses for invalid or missing records.
- Data tier decision: Add required Mongoose fields and the teams' empty-members default, preserving the existing idempotent seed behavior.
- Activity tracking approach: Validate input and existing user/team references, then persist an activity with points based on minutes and the current timestamp.
- Team management approach: Validate team details and member IDs, then create and list teams with their member IDs.
- Leaderboard approach: Sum activity points per team, sort descending, and assign 1-based ranks.
- Workout suggestions approach: Find the user by email, prefer workouts matching their fitness goal or recent activity, and return a reason; respond 404 for an unknown user.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
- API command: `npm run test:api --prefix octofit-tracker/backend`
- Frontend command: `npm test --prefix octofit-tracker/frontend`
- Backend build command: `npm run build --prefix octofit-tracker/backend`
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`

Initial contract-test results: the data suite had four schema-validation failures while the seed/idempotency test passed; the API suite had four unimplemented behavior failures; the frontend suite had fifteen failures across data rendering and loading, empty, and error states. The suites are run again after their corresponding tier changes; a failure indicates that tier still does not satisfy its contract.

Verification after implementation: the backend suite passed all 9 tests, the frontend suite passed all 15 tests, and both backend and frontend builds passed.
