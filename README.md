# Equipment Tracker

Track equipment (name, type, status) with changes shown live in every open tab.

**Stack:** React (Vite), Node.js, Express, Socket.IO, SQLite, JWT, Docker.

## Run with Docker

    docker compose up --build

Open http://localhost:4000 and sign in with `admin` / `admin123`.

## Run locally (Node 22.13 or newer)

    # terminal 1: API on port 4000
    cd server && npm install && npm run dev

    # terminal 2: UI on http://localhost:5173
    cd client && npm install && npm run dev

Run the API tests with `cd server && npm test`.

To see live updates, open the app in two tabs and change a status.

## Configuration

| Variable | Default | Notes |
|---|---|---|
| `PORT` | `4000` | Local runs only; Compose maps 4000 |
| `DB_PATH` | `data.db` | `/data/data.db` in Docker |
| `JWT_SECRET` | development value | Set your own for real use |
| `ADMIN_USER` / `ADMIN_PASSWORD` | `admin` / `admin123` | Used when the account is first created |

## API

All `/api/equipment` routes need `Authorization: Bearer <token>`.

| Method | Path | Body | Success |
|---|---|---|---|
| POST | `/api/auth/login` | `username, password` | `{ token }` |
| GET | `/api/equipment` | | list |
| POST | `/api/equipment` | `name, type, status` | 201, item |
| PATCH | `/api/equipment/:id` | changed fields and `version` | item |
| DELETE | `/api/equipment/:id` | | 204 |

Statuses: `available`, `in_use`, `maintenance`, `retired`.
Errors are `{ "error": "message" }` with 400, 401, 404, 409 or 500.

Socket events (token required to connect): `equipment:saved` (full item) and
`equipment:deleted` (`{ id }`).

## Database

- `users`: id, username (unique), password_hash (bcrypt)
- `equipment`: id, name, type, status, version, created_at, updated_at

`CHECK` constraints enforce valid statuses and field lengths.

## Design decisions

- **REST for writes, sockets for notifications.** Validation and auth stay in one
  clear path, and the server broadcasts only after the database write succeeds.
- **Optimistic locking.** An edit based on an old `version` gets a 409, so two
  operators cannot silently overwrite each other.
- **Reload on reconnect.** A tab that was offline catches up.
- **SQLite, built into Node.** No database server or native module to set up.
  Node 22 may print an "experimental" warning for it, which is harmless.

## Project layout

    server/src   config, db, auth, validation, repository, routes
    server/test  API and live-event tests
    client/src   API helper, live-sync hook, components

## Limitations

One shared admin account, no roles or login rate limiting, token kept in
`localStorage`, and a single server instance (scaling out would need a
Socket.IO adapter and a server database).
