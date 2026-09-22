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

# Levanta los servicios
up:
    docker compose up -d

# Los baja (los datos sobreviven, están en el volumen)
down:
    docker compose down

# Estado
ps:
    docker compose ps

# Logs en vivo
logs:
    docker compose logs -f

# Reinicia la base
restart:
    docker compose restart db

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
