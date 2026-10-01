# myContacts

A contacts manager built as a take-home for E-Health | Assertus, following their
design document: log in, browse and search contacts, add and edit them, import a CSV,
and export everything as XML that validates against the provided XSD.

**Live:** https://mycontacts.kiri231.com

## Getting in

The design document defines login by username only, so there is no password. Type any
username (up to 20 characters) and press ENTER. That name is stamped as
`LastUpdateUserName` on every contact you add, edit, or import.

Every screen and every API endpoint requires that session. Calling the API without it
returns `401`.

## Run it locally

You need Docker with Compose 2.20 or newer, and git. On Windows, run it from WSL2
(untested). On a clean Linux VM, the running stack used about 2 GB of memory, and
SQL Server is limited to 2 GB.

<!-- clone step: pending until the repo is public -->

From the repo root, run:

```sh
./setup.sh
```

It asks before each step. Use `./setup.sh -y` to skip the questions. The script:

1. checks the prerequisites
2. installs `just`, the command runner used for everything else
3. copies `.env.example` to `.env`
4. starts the stack with `just up dev`
5. waits for `/health/ready`, then runs the e2e suite with `just e2e` (32 tests)
6. loads the 10 seed contacts with `just reset`

When it finishes, the app is at http://localhost:4200.

The local database is SQL Server 2022 with no volume, so `just down dev` deletes
all the data.

## How it's built

| Layer | Technology |
|---|---|
| Web | Angular 22 (standalone components, signals, Signal Forms) |
| API | ASP.NET Core on .NET 10, Entity Framework Core |
| Database | SQL Server 2022 |
| Edge | Shared Caddy at the edge of the VPS ([Kiri23/kiriInfra](https://github.com/Kiri23/kiriInfra/tree/main/services/kiri-edge)), with automatic HTTPS; this app joins it with two labels |

Production runs as a Docker Compose project on a single VPS. Every push to `master`
builds an image in GitHub Actions, publishes it to GHCR, and redeploys. After each
deploy, the full e2e suite runs against the live site; tests that write to the
database skip themselves outside dev.

## Commands

Day-to-day commands live in the `justfile` and run with [`just`](https://github.com/casey/just),
which `./setup.sh` installs. Run `just` with no arguments to list every recipe. Recipes that
take a mode (`dev` or `prod`) default to `dev`, so prod is only touched when you name it.
The main ones:

| Command | What it does |
|---|---|
| `just up` | Builds and starts the dev stack |
| `just e2e [url]` | Runs the e2e suite in headless Chromium, against `http://localhost:4200` by default |
| `just validate <file>` | Validates an exported XML file against the XSD from the design document |
| `just reset [dev\|prod]` | Logs in and puts the database back to the 10 seed contacts |
| `just deploy` | Triggers the production deploy in GitHub Actions and follows it. Needs push access to the repo |

## Resetting the data

`POST /api/reset` clears the database and loads the 10 seed contacts again. The design
document asks for a reset endpoint but no button for it, so there is none in the UI.
Like the rest of the API, it needs a session: without one it returns `401`.

From the browser, log in first, then run this in the console:

```js
await fetch('/api/reset', { method: 'POST' }).then(r => r.json())
```

From a terminal, log in and reuse the session cookie:

```sh
curl -c cookies.txt -X POST https://mycontacts.kiri231.com/api/login \
  -H 'Content-Type: application/json' -d '{"username":"reviewer"}'
curl -b cookies.txt -X POST https://mycontacts.kiri231.com/api/reset
```

Both return `{"contacts":10}`. With the repo checked out, `just reset` does the same
against dev, and `just reset prod` against the live site.
