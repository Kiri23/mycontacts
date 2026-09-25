# myContacts: command runner
#
# Run `just` with no arguments to list the recipes.
# Database variables come from .env (not committed). DB_NAME tells migrate and count
# which database to use: myContacts_dev in this checkout. For prod:
# DB_NAME=myContacts just migrate

set dotenv-load := true

DB_CONTAINER := env("DB_CONTAINER", "mycontacts-db")
SQLCMD := "/opt/mssql-tools18/bin/sqlcmd"
DB_HOST := env("DB_HOST", "100.93.155.2,1433")
EF_CONN := "Server=" + DB_HOST + ";User Id=sa;TrustServerCertificate=True"

# List the recipes
default:
    @just --list

# --- database ---

# Open an interactive SQL prompt inside the container
db:
    docker exec -it {{DB_CONTAINER}} {{SQLCMD}} -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -C

# usage: just sql db/schema.sql
# Run a .sql file against the database
sql FILE:
    docker exec -i {{DB_CONTAINER}} {{SQLCMD}} -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -C < {{FILE}}

# usage: just q "SELECT COUNT(*) FROM Contacts"
# Run a single query
q QUERY:
    docker exec -i {{DB_CONTAINER}} {{SQLCMD}} -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -C -Q "{{QUERY}}"

# List the databases
dbs:
    @just q "SELECT name FROM sys.databases"

# Count the contacts (10 after the seed, 13 after importing contacts.csv)
count:
    @just q "USE $DB_NAME; SELECT COUNT(*) AS Contacts FROM Contacts"

# usage: just reset | just reset prod
# Reset the database to the 10 seed contacts, logging in first (reset requires a session)
reset MODE="dev":
    #!/usr/bin/env bash
    set -euo pipefail
    case "{{MODE}}" in
        dev) base="http://localhost:4200" ;;
        prod) base="https://mycontacts.kiri231.com" ;;
        *) echo "unknown mode: {{MODE}} (use dev or prod)"; exit 1 ;;
    esac
    jar=$(mktemp)
    trap 'rm -f "$jar"' EXIT
    curl -sf -c "$jar" -o /dev/null -H "Content-Type: application/json" -d '{"username":"just"}' "$base/api/login"
    result=$(curl -sf -b "$jar" -X POST "$base/api/reset")
    echo "reset {{MODE}} ($base) -> $result"

# --- containers ---
#
# Every recipe here takes the mode: dev or prod. They are two Compose projects that
# run side by side: prod (mycontacts) on the public domain, dev (mycontacts-dev) on
# Tailscale. The mode defaults to dev, so prod is only touched when you name it.

# usage: just up dev
# Start dev. Prod is never started by hand: it changes only on push (just deploy)
up MODE="dev":
    #!/usr/bin/env bash
    set -euo pipefail
    if [ "{{MODE}}" = "prod" ]; then
        echo "prod changes only on push: use just deploy (it deploys what is on master)"
        exit 1
    fi
    docker compose -f compose.{{MODE}}.yaml up -d --build --remove-orphans

# Deploys master as it is on GitHub, not your unpushed changes
# Trigger the prod deploy in GitHub Actions and follow it live
deploy:
    #!/usr/bin/env bash
    set -euo pipefail
    gh workflow run deploy.yml --ref master
    sleep 5
    run_id=$(gh run list --workflow deploy.yml --limit 1 --json databaseId --jq ".[0].databaseId")
    gh run watch "$run_id" --exit-status

# Stop the stack. Dev data is lost (its database has no volume); prod data survives
down MODE="dev":
    docker compose -f compose.{{MODE}}.yaml down

# Show container status
ps MODE="dev":
    docker compose -f compose.{{MODE}}.yaml ps

# usage: just logs dev | just logs dev web
# Follow the logs, of everything or of one service
logs MODE="dev" *SERVICE:
    docker compose -f compose.{{MODE}}.yaml logs -f {{SERVICE}}

# usage: just restart web | just restart web prod
# Restart a service (needed after editing angular.json or proxy.conf.json)
restart SERVICE MODE="dev":
    docker compose -f compose.{{MODE}}.yaml restart {{SERVICE}}

# usage: just dc dev exec backend bash
# Any other compose command
dc MODE="dev" *ARGS:
    docker compose -f compose.{{MODE}}.yaml {{ARGS}}

# --- external contracts ---

# Download seed.json, contacts.csv and schema.xsd again from ehrez.com
contracts:
    mkdir -p contracts
    cd contracts && curl -sO https://www.ehrez.com/dev/resources/myContacts/seed.json
    cd contracts && curl -sO https://www.ehrez.com/dev/resources/myContacts/contacts.csv
    cd contracts && curl -sO https://www.ehrez.com/dev/resources/myContacts/schema.xsd
    @ls -la contracts

# usage: just validate export.xml
# Validate an exported XML file against the XSD from the design document
validate FILE:
    docker run --rm \
      -v "$(realpath {{FILE}})":/data/file.xml:ro \
      -v "$PWD/contracts":/data/contracts:ro \
      alpine:3.20 sh -c "apk add --no-cache -q libxml2-utils && xmllint --schema /data/contracts/schema.xsd /data/file.xml --noout"

# --- end-to-end ---

# usage: just e2e | just e2e https://mycontacts.kiri231.com
# Run the e2e tests in headless Chromium against dev, or against the URL you pass
e2e BASE="http://localhost:4200":
    docker build -q -t mycontacts-e2e e2e > /dev/null
    docker run --rm --network host --user "$(id -u):$(id -g)" -e HOME=/tmp -v "$PWD/e2e":/app/e2e -v "$PWD/contracts":/app/contracts:ro -e E2E_BASE={{BASE}} -e E2E_HOST_RULES -e E2E_RUN_ID="$(date +%Y%m%d-%H%M%S)" mycontacts-e2e node --test --test-concurrency=1 --test-reporter=spec

# --- EF Core migrations ---

# usage: just migration InitialCreate
# Create a new migration
migration NAME:
    cd api && ConnectionStrings__Default="{{EF_CONN}};Database=$DB_NAME;Password=$MSSQL_SA_PASSWORD" dotnet ef migrations add {{NAME}}

# Apply pending migrations to the database
migrate:
    cd api && ConnectionStrings__Default="{{EF_CONN}};Database=$DB_NAME;Password=$MSSQL_SA_PASSWORD" dotnet ef database update

# List the migrations and which ones are applied
migrations:
    cd api && ConnectionStrings__Default="{{EF_CONN}};Database=$DB_NAME;Password=$MSSQL_SA_PASSWORD" dotnet ef migrations list
