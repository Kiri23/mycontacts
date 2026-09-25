# myContacts — command runner
#
# `just` sin argumentos lista las recetas disponibles.
# Las variables de la base salen de .env (que no se commitea). DB_NAME dice a cual
# base apuntan migrate y count: myContacts_dev en este checkout. Para prod:
# DB_NAME=myContacts just migrate

set dotenv-load := true

DB_CONTAINER := "mycontacts-db"
SQLCMD := "/opt/mssql-tools18/bin/sqlcmd"
DB_HOST := "100.93.155.2,1433"
EF_CONN := "Server=" + DB_HOST + ";User Id=sa;TrustServerCertificate=True"

# Lista las recetas
default:
    @just --list

# --- base de datos ---

# Abre un prompt interactivo de SQL dentro del contenedor
db:
    docker exec -it {{DB_CONTAINER}} {{SQLCMD}} -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -C

# Corre un archivo .sql contra la base
# uso: just sql db/schema.sql
sql FILE:
    docker exec -i {{DB_CONTAINER}} {{SQLCMD}} -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -C < {{FILE}}

# Corre una query suelta
# uso: just q "SELECT COUNT(*) FROM Contacts"
q QUERY:
    docker exec -i {{DB_CONTAINER}} {{SQLCMD}} -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -C -Q "{{QUERY}}"

# Lista las bases que existen
dbs:
    @just q "SELECT name FROM sys.databases"

# Cuenta los contactos — el oracle del IMPORT vive acá (seed=10, post-import=13)
count:
    @just q "USE $DB_NAME; SELECT COUNT(*) AS Contactos FROM Contacts"

# Deja la base en los 10 contactos del seed, pasando por el login (el reset exige sesion)
# uso: just reset | just reset http://vps2.tailc0560d.ts.net:4200
reset BASE="https://mycontacts.kiri231.com":
    #!/usr/bin/env bash
    set -euo pipefail
    jar=$(mktemp)
    trap 'rm -f "$jar"' EXIT
    curl -sf -c "$jar" -o /dev/null -H "Content-Type: application/json" -d '{"username":"just"}' {{BASE}}/api/login
    result=$(curl -sf -b "$jar" -X POST {{BASE}}/api/reset)
    echo "reset {{BASE}} -> $result"

# --- contenedores ---
#
# Todas piden el modo: dev o prod. Son dos proyectos de Compose que corren a
# la vez — prod (mycontacts) en el dominio publico, dev (mycontacts-dev) en
# Tailscale. No hay compose por defecto: cada comando dice a cual le habla.

# Levanta dev. Prod no se levanta a mano: cambia solo por push (just deploy)
# uso: just up dev
up MODE:
    #!/usr/bin/env bash
    set -euo pipefail
    if [ "{{MODE}}" = "prod" ]; then
        echo "prod cambia solo por push: usa just deploy (despliega lo que esta en master)"
        exit 1
    fi
    docker compose -f compose.{{MODE}}.yaml up -d --build --remove-orphans

# Dispara el deploy de prod en GitHub Actions y lo sigue en vivo
# Despliega master tal como esta en GitHub, no tus cambios sin pushear
deploy:
    #!/usr/bin/env bash
    set -euo pipefail
    gh workflow run deploy.yml --ref master
    sleep 5
    run_id=$(gh run list --workflow deploy.yml --limit 1 --json databaseId --jq ".[0].databaseId")
    gh run watch "$run_id" --exit-status

# Los baja (los datos sobreviven, estan en el volumen)
down MODE:
    docker compose -f compose.{{MODE}}.yaml down

# Estado
ps MODE:
    docker compose -f compose.{{MODE}}.yaml ps

# Logs en vivo — de todo, o de un servicio
# uso: just logs dev | just logs dev web
logs MODE *SERVICE:
    docker compose -f compose.{{MODE}}.yaml logs -f {{SERVICE}}

# Reinicia un servicio — necesario tras editar angular.json o proxy.conf.json
# uso: just restart dev web
restart MODE SERVICE:
    docker compose -f compose.{{MODE}}.yaml restart {{SERVICE}}

# Cualquier otro comando de compose
# uso: just dc dev exec backend bash
dc MODE *ARGS:
    docker compose -f compose.{{MODE}}.yaml {{ARGS}}

# --- contratos externos ---

# Re-descarga seed.json, contacts.csv y schema.xsd desde ehrez.com
contracts:
    mkdir -p contracts
    cd contracts && curl -sO https://www.ehrez.com/dev/resources/myContacts/seed.json
    cd contracts && curl -sO https://www.ehrez.com/dev/resources/myContacts/contacts.csv
    cd contracts && curl -sO https://www.ehrez.com/dev/resources/myContacts/schema.xsd
    @ls -la contracts

# Valida un XML exportado contra el XSD del doc
# uso: just validate export.xml
validate FILE:
    docker run --rm \
      -v "$(realpath {{FILE}})":/data/file.xml:ro \
      -v "$PWD/contracts":/data/contracts:ro \
      alpine:3.20 sh -c "apk add --no-cache -q libxml2-utils && xmllint --schema /data/contracts/schema.xsd /data/file.xml --noout"

# --- end-to-end ---

# Corre los tests e2e en un Chromium headless contra dev, o contra la URL que le pases
# uso: just e2e | just e2e https://mycontacts.kiri231.com
e2e BASE="http://vps2.tailc0560d.ts.net:4200":
    docker build -q -t mycontacts-e2e e2e > /dev/null
    docker run --rm --network host --user "$(id -u):$(id -g)" -e HOME=/tmp -v "$PWD/e2e":/app/e2e -v "$PWD/contracts":/app/contracts:ro -e E2E_BASE={{BASE}} -e E2E_HOST_RULES -e E2E_RUN_ID="$(date +%Y%m%d-%H%M%S)" mycontacts-e2e node --test --test-concurrency=1 --test-reporter=spec

# --- migraciones de EF Core ---

# Crea una migracion nueva
# uso: just migration InitialCreate
migration NAME:
    cd api && ConnectionStrings__Default="{{EF_CONN}};Database=$DB_NAME;Password=$MSSQL_SA_PASSWORD" dotnet ef migrations add {{NAME}}

# Aplica las migraciones pendientes a la base
migrate:
    cd api && ConnectionStrings__Default="{{EF_CONN}};Database=$DB_NAME;Password=$MSSQL_SA_PASSWORD" dotnet ef database update

# Lista las migraciones y cuales estan aplicadas
migrations:
    cd api && ConnectionStrings__Default="{{EF_CONN}};Database=$DB_NAME;Password=$MSSQL_SA_PASSWORD" dotnet ef migrations list
