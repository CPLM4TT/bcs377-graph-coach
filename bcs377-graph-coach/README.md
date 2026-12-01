# Graph Coach

Graph Coach is a BCS 377 project for practicing graph algorithms. The first exercise will walk students through Dijkstra’s algorithm one step at a time.

## Current features

- A responsive landing page with an overview of Dijkstra’s algorithm.
- An Express server and a JSON health endpoint at `/api/health`.

## Run locally

With Node.js and npm installed, run these commands from the project folder:

```bash
npm install
npm start
```

Open [http://localhost:3000](http://localhost:8082). To verify the server is responding, open [http://localhost:3000/api/health](http://localhost:3000/api/health).

## Planned features

- Sign up, sign in, and a protected practice page.
- Step-by-step exercises with answers checked by JavaScript.
- Contextual hints using the Google Gemini API.
- PostgreSQL tables for accounts, sessions, and practice attempts.