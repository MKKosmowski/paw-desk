# pawdesk

[Wersja polska](README_pl.md)

The application consists of an Angular frontend and an Express backend. It is used to register tickets, track their status and hold conversations on tickets.

![Application dashboard](screenshot.png)

## Running the application

### Backend

In the `backend` directory:

```bash
npm install
```

Start MongoDB first (see [MongoDB](#mongodb)). Create a `.env` file based on `.env.example`, setting `MONGODB_URI` (the application user and password from the root `.env`) and `SESSION_SECRET`, then run:

```bash
npm run dev
```

The backend runs at `http://localhost:3000`.

### Frontend

In the `frontend` directory:

```bash
npm install
npm start
```

The frontend runs at `http://localhost:4200`. The `ng serve` server forwards `/api/...` requests to the backend (`localhost:3000`) according to `frontend/proxy.conf.json`, so always open the application via `http://localhost:4200`.

### Running in Docker (LAN)

The whole application (nginx with the frontend, backend, MongoDB) starts with a single command. In the root `.env` (from `.env.example`) set the Mongo passwords and `SESSION_SECRET` (the backend in the container does not use `backend/.env`). From the project root:

```bash
docker compose up -d --build
```

Then import the seed data (see [Importing the seed data](#importing-the-seed-data)) and open `https://<computer-IP>:8444/` (the certificate is self-signed, so the browser will show a warning until you import it – see [HTTPS certificate](#https-certificate)).

- Only nginx (port 8444) is exposed. The backend (`:3000`) and MongoDB are not exposed to the LAN; nginx forwards `/api/...` to the backend over Docker's internal network.
- Data (`mongo-data`) and uploaded images (`uploads`) are stored in Docker volumes, so restarting the containers does not remove them. Sessions are stored in Mongo, so users also stay logged in.
- After changing the code, run `docker compose up -d --build` again. Logs: `docker compose logs -f`.
- If another computer cannot reach the application, check the firewall (inbound traffic on port 8444/tcp). If port 8444 is taken, change the `ports` mapping of the `nginx` service in `docker-compose.yml`.
- HTTPS: nginx listens on `443` inside the container with the certificate from `certs/`. With HTTPS set `COOKIE_SECURE=true` in `.env` (without HTTPS a cookie with `true` does not work).
- The production compose file also runs Elasticsearch, Kibana and Filebeat (about 2.2 GB more RAM) – described in [Monitoring](#monitoring-elasticsearch--kibana).

### HTTPS certificate

The self-signed certificate is generated once, on the server, in the `certs/` folder (the folder must be in `.gitignore`, and the `server.key` key stays only on the server). In that folder (replace `<server-IP>` with the server's IP address):

```bash
openssl req -x509 -newkey rsa:2048 -nodes -sha256 -days 365 \
  -keyout server.key -out server.crt \
  -subj "/CN=<server-IP>" \
  -addext "subjectAltName=IP:<server-IP>" \
  -addext "basicConstraints=critical,CA:TRUE" \
  -addext "keyUsage=critical,digitalSignature,keyCertSign" \
  -addext "extendedKeyUsage=serverAuth"
```

Then set the permissions: `sudo chown root:root server.key && sudo chmod 600 server.key && chmod 644 server.crt`. Import `server.crt` as a trusted certificate authority on the computer/phone (Firefox has its own certificate store). After changing the certificate: `docker compose restart nginx`.

### Deploying to a server

Suggested path: copy the repository contents to a server with Docker (e.g. `git clone`, or an archive from `git archive HEAD` sent with `scp`), put the `.env` file (based on `.env.example`) and the `certs/` folder with the certificate (section [HTTPS certificate](#https-certificate)) in the project folder, then run `docker compose up -d --build` in that folder. For later deployments replace the project files (except `.env` and `certs/`) and run the command again – data in Docker volumes is kept.

### Monitoring (Elasticsearch + Kibana)

Only in `docker-compose.yml` (not in dev). Docker sends the logs of the `mongo`, `backend` and `nginx` containers (`syslog` driver, UDP) to Filebeat, which stores them in Elasticsearch, and they are browsed in Kibana. The backend and nginx log JSON (HTTP requests, errors, user actions).

- Host requirement (one-time): `sudo sysctl -w vm.max_map_count=262144` and a `vm.max_map_count=262144` entry in `/etc/sysctl.d/`.
- Kibana listens only on the server's `127.0.0.1:5601`. Access it through an SSH tunnel:

  ```bash
  ssh -L 5601:localhost:5601 <user>@<server-IP>
  ```

  then open `http://localhost:5601` in the browser (the first start of Kibana can take a few minutes).
- First steps: Discover → create a `filebeat-*` data view (time field `@timestamp`). The container is in the `log.syslog.appname` field, application fields in `app.*` (e.g. `app.status >= 500`, `app.message : "activity"`).
- Retention: 7 days (`filebeat` ILM policy).
- Troubleshooting: `docker compose logs filebeat`, `docker compose ps`.

## API documentation

Full endpoint documentation (OpenAPI/Swagger) is in [`docs/api/openapi.yaml`](docs/api/openapi.yaml). Routes are described in the `docs/api/paths/` files, and shared schemas in `docs/api/components.yaml`. Operations that require login use the session cookie.

Images attached to tickets (PNG/JPEG up to 2 MB) are stored by the backend in the `backend/uploads/` directory. The directory is created automatically on startup and is in `.gitignore`; the image endpoints are described in the API documentation.

Browser preview (without adding dependencies to the project) – the command generates a static HTML file that you open in the browser. From the project root:

```bash
npx @redocly/cli build-docs docs/api/openapi.yaml -o docs/api/redoc-static.html
```

## Entry format

An entry contains, among others:

```json
{
  "userId": "user-id",
  "title": "Problem z logowaniem",
  "description": "Opis problemu",
  "category": "account",
  "status": "open",
  "createdAt": "2026-11-03T08:00:00.000Z"
}
```

A full description of the fields of all collections (`users`, `categories`, `entry`, `messages`, `logs`), including the user account format, is in [`seed/SCHEMA.md`](seed/SCHEMA.md).

## MongoDB

The connection is configured in `backend/db.js`. Current entry data is stored in the `entry` collection, and accounts in the `users` collection. A password change request is stored in the account as `pendingPassword` (bcrypt hash); the field is removed after the administrator's decision. Sessions of logged-in users are stored in the `sessions` collection (created automatically by `connect-mongo`, the seed does not touch it), so restarting the backend does not log users out.

### Running MongoDB (Docker)

For local development MongoDB runs in a container (requires Docker Desktop) defined in `docker-compose.dev.yml` – it contains only Mongo, while the backend and frontend run outside Docker (hot reload). `docker-compose.yml` is the production version (the whole application). There are two `.env` files:

- the root `.env` (from `.env.example`) – Docker settings: the Mongo administrator password and the application's user, password and database name,
- `backend/.env` (from `backend/.env.example`) – backend settings; `MONGODB_URI` must contain the same application user and password as the root `.env`.

From the project root:

```bash
docker compose -f docker-compose.dev.yml up -d
```

Port `27017` is reachable only from this computer (`127.0.0.1`), not from the network (in the production version it is not exposed at all). Data is stored in the `mongo-data` Docker volume, so restarting the container does not remove it. The application user (access only to the `project` database) is created only on the first start, on an empty volume; changing the passwords later requires changing them manually in Mongo or removing the data (`docker compose -f docker-compose.dev.yml down -v`).

### Importing the seed data

The `seed/data.json` file contains data for the `users`, `categories`, `entry`, `messages` and `logs` collections (field descriptions in `seed/SCHEMA.md`). The file is in MongoDB Extended JSON format and is a single object with five arrays, so `mongoimport` cannot load it directly. The `seed/import.js` script imports it through `mongosh` inside the container (nothing needs to be installed). From the project root (in the production version omit `-f docker-compose.dev.yml`):

```bash
docker compose -f docker-compose.dev.yml exec mongo mongosh -u root -p --authenticationDatabase admin /seed/import.js
```

`-u` is the administrator name from the root `.env` (`MONGO_INITDB_ROOT_USERNAME`); enter the password (`MONGO_INITDB_ROOT_PASSWORD`) when prompted, so it does not end up in the command history. **Warning:** the script clears these five collections before inserting the data, so it removes existing entries, accounts, categories, messages and logs.

Seed accounts: `admin` (role `admin`) and `jan` (role `user`), both with the password `haslo123`.

## Tests

```bash
cd backend
npm test

cd ../frontend
npm test -- --watch=false
npm run build
```
