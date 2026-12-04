# Graph Coach

Graph Coach is a BCS 377 web app for practicing graph algorithms.

## Current features

- Responsive landing page and Express health endpoint at `/api/health`.
- Account signup with input validation and salted scrypt password hashes stored in PostgreSQL.
- Sign-in, sign-out, and a protected practice dashboard with PostgreSQL-backed sessions.
- Three interactive Dijkstra exercises with weighted edge tables, step-by-step grading, and a final distance table.
- Contextual Gemini hints after an incorrect answer, with built-in practice hints when the API is unavailable.

## Run locally

Use Node.js 24 and a running PostgreSQL server. Run these commands in the folder containing `package.json`. Run `createdb` once. Reuse your `.env` if you already created it.

```bash
npm install
createdb graph_coach
psql -v ON_ERROR_STOP=1 -d graph_coach -f db/schema.sql
cp -n .env.example .env
node -p "require('node:crypto').randomBytes(32).toString('hex')"
```

Paste the generated value after `SESSION_SECRET=` in `.env`. Update `DATABASE_URL` if your local database requires credentials.

```bash
npm start
```

Open [localhost:8082](http://localhost:8082) to create an account and sign in. Visiting [localhost:8082/practice](http://localhost:8082/practice) while signed out should send you to the sign-in page.

## Google Gemini API

Graph Coach calls the Gemini Developer API from Express using `generateContent`. The default model is `gemini-3.1-flash-lite`. Create an API key in [Google AI Studio](https://aistudio.google.com/apikey) and add it to your local `.env`:

```dotenv
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-3.1-flash-lite
```

Restart the server, sign in, and submit an incorrect answer on the practice page. Click **Get a hint**. A **Gemini hint** label confirms the API supplied the hint. A **Practice hint** label indicates the built-in fallback. The API receives only the graph step and attempted answer. The app grades answers with its Dijkstra solver. Keep the API key in `.env` or Render environment variables.

## Database schema

- `users` stores `id` (primary key), `username` and `email` (both unique), `password_hash`, and `created_at`.
- `sessions` stores `sid` (primary key), `sess` (JSON session data), and `expire` (expiration time).

## Deploy

1. Create a free Neon PostgreSQL database and run `db/schema.sql` in the Neon SQL Editor.
2. Create a free Render Web Service from the GitHub repo. Set Root Directory to `bcs377-graph-coach`, Build Command to `npm ci`, and Start Command to `npm start`.
3. Set `DATABASE_URL` to your Neon connection string. Set `SESSION_SECRET` to a fresh random value, `NODE_VERSION` to `24.22.1`, and `NODE_ENV` to `production`. Add `GEMINI_API_KEY` and optionally `GEMINI_MODEL`.
4. Test signup, sign-in, the dashboard, Gemini hints, and sign-out using the Render HTTPS URL.

## Planned features

Practice history.