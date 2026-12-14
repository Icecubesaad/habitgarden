# HabitGarden

A small habit tracker with SQLite-backed habits, dated check-ins, and consecutive-day streaks. Demo content is synthetic.

## Run locally

Requires Node.js 20+ and npm.

```sh
npm ci
npm start
```

Visit http://localhost:3000. Run functional tests with `npm test`.

## Configuration

- `PORT`: HTTP listen port; defaults to `3000`.
- `DB_PATH`: SQLite database file; defaults to `./data/habits.db` relative to the working directory. Its parent directory is created automatically.

## API

`GET /health`; `GET/POST /api/habits`; `GET/PUT/DELETE /api/habits/{id}`; `GET/POST /api/habits/{id}/check-ins`; `GET/PUT/DELETE /api/check-ins/{id}`; `GET /api/habits/{id}/streak`. Habits require a name (1-100 chars), description (up to 300 chars), and cadence (`daily` or `weekly`). Check-ins require a real ISO calendar date and optional note (up to 500 chars). Duplicate habit/date check-ins return 409.

## Docker

`docker build -t habitgarden .` compiles the native SQLite module and runs tests during the image build. Mount a persistent volume at `/app/data` when running the container.
