FROM node:22 AS web
WORKDIR /web
COPY web/myContact/package.json web/myContact/package-lock.json ./
RUN npm ci
COPY web/myContact/ ./
RUN npx ng build

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS api
WORKDIR /src
COPY api/api.csproj ./
RUN dotnet restore
COPY api/ ./
COPY --from=web /web/dist/myContact/browser ./wwwroot
RUN dotnet publish -c Release -o /out --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=api /out ./
COPY contracts/seed.json ./contracts/seed.json
ENV ASPNETCORE_URLS=http://0.0.0.0:8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "api.dll"]
