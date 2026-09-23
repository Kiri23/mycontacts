# myContacts — command runner
#
# `just` sin argumentos lista las recetas disponibles.
# Las variables de la base salen de .env (que no se commitea).

set dotenv-load := true

DB_CONTAINER := "mycontacts-db"
SQLCMD := "/opt/mssql-tools18/bin/sqlcmd"
DB_HOST := "100.93.155.2,1433"
EF_CONN := "Server=" + DB_HOST + ";Database=myContacts;User Id=sa;TrustServerCertificate=True"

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
    @just q "USE myContacts; SELECT COUNT(*) AS Contactos FROM Contacts"

# --- contenedores ---
#
# Todas piden el modo: dev o prod. Son dos proyectos de Compose que corren a
# la vez — prod (mycontacts) en el dominio publico, dev (mycontacts-dev) en
# Tailscale. No hay compose por defecto: cada comando dice a cual le habla.

# Levanta un modo y borra los servicios que ese modo no tiene
# uso: just up dev | just up prod
up MODE:
    docker compose -f compose.{{MODE}}.yaml up -d --build --remove-orphans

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
    xmllint --schema contracts/schema.xsd {{FILE}} --noout

# --- migraciones de EF Core ---

# Crea una migracion nueva
# uso: just migration InitialCreate
migration NAME:
    cd api && ConnectionStrings__Default="{{EF_CONN}};Password=$MSSQL_SA_PASSWORD" dotnet ef migrations add {{NAME}}

# Aplica las migraciones pendientes a la base
migrate:
    cd api && ConnectionStrings__Default="{{EF_CONN}};Password=$MSSQL_SA_PASSWORD" dotnet ef database update

# Lista las migraciones y cuales estan aplicadas
migrations:
    cd api && ConnectionStrings__Default="{{EF_CONN}};Password=$MSSQL_SA_PASSWORD" dotnet ef migrations list
