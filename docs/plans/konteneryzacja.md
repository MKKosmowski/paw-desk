# Plan: kontenery (Docker) + nginx

Plan dla punktu „nginx i całe security" z `todo.md`. Napisany tak, żeby mógł go
podjąć inny agent bez czytania wcześniejszej rozmowy. Przed implementacją
przeczytaj `CLAUDE.md` i `AGENTS.md` (prosty kod, styl jak w projekcie, docs API
aktualizowane razem z backendem).

Status: **zaplanowane (2026-11-15), nic nie zaimplementowano.** Decyzje z
sekcji „Decyzje" są ustalone z użytkownikiem; jeśli użytkownik później coś
zmieni, jego wersja wygrywa nad tym planem.

## User story

Jako **właściciel aplikacji** chcę uruchomić całość (frontend, backend, baza)
jedną komendą `docker compose up` na komputerze z Windows, aby aplikacja
działała w sieci LAN pod jednym adresem, a baza i backend nie były dostępne z
zewnątrz.

Kryteria akceptacji:

1. `docker compose up -d --build` w katalogu głównym uruchamia 3 kontenery:
   `nginx` (z frontendem), `backend`, `mongo`.
2. Z innego komputera w LAN aplikacja działa pod `http://<IP-hosta>/`
   (port 80). Odświeżenie dowolnej podstrony (np. `/admin`) nie daje 404.
3. Z LAN-u nie da się połączyć bezpośrednio z backendem (`:3000`) ani z Mongo
   (`:27017`).
4. Mongo wymaga hasła; backend łączy się osobnym użytkownikiem, który ma
   dostęp tylko do bazy `project`.
5. Restart kontenerów nie usuwa danych, obrazów z uploadu ani nie wylogowuje
   użytkowników.
6. Dev dalej działa jak dotychczas (`npm run dev` + `npm start` na hoście),
   tylko Mongo startuje z kontenera.

## Decyzje

| Pytanie | Decyzja | Dlaczego |
|---|---|---|
| Ile kontenerów | 3: `nginx` (frontend w środku), `backend`, `mongo` | Standardowy sposób wdrażania SPA: Angular po buildzie to pliki statyczne, a nginx je serwuje i jednocześnie jest reverse proxy. Osobny kontener frontendu nic by nie dał. |
| Prefiks `/api` | W backendzie (nie obcinamy w nginx) | Ta sama ścieżka w dev, prod, testach i Swaggerze. Backend już prawie wszystko ma pod `/api`, poza `/check`. |
| Adres API we frontendzie | Względny (`/api/...`) | Frontend i API pod jednym adresem → brak CORS. |
| CORS | Usuwamy (`cors` + `isAllowedLanOrigin`) | Jeden origin w prod (nginx) i w dev (proxy `ng serve`). |
| HTTPS | Na razie tylko HTTP | Decyzja użytkownika; self-signed później, osobno. `secure` ciasteczka sterowane zmienną `COOKIE_SECURE`, żeby migracja była zmianą konfiguracji. |
| Sesje | `connect-mongo` (sesje w kolekcji `sessions`) | `MemoryStore` gubi sesje przy restarcie i nie jest do produkcji. Zgoda użytkownika na zależność: tak (o ile to kilka zrozumiałych linijek). |
| Obrazy (upload) | Bez zmian: backend sprawdza uprawnienia i wysyła plik; katalog `uploads` jako wolumen | Przy ruchu w LAN wystarczy. `X-Accel-Redirect` / MinIO – nie teraz. |
| Mongo w dev | Kontener z tego samego `docker-compose.yml`, port tylko na `127.0.0.1:27017` | Jeden plik compose; port widoczny tylko z hosta, nie z LAN-u. |
| Dane Mongo i uploady | Wolumeny nazwane (nie bind mount do katalogu na dysku Windows) | Docker Desktop działa przez WSL 2; bind mounty z dysku Windows są wolne, a Mongo bywa na nich niestabilne. |
| Seed | Ręcznie, jedną komendą przez kontener (`docker compose exec`) | Nie wymaga instalowania `mongosh` na hoście; dane demo nie wgrywają się same w „produkcji". |
| Node w obrazach | `node:24-alpine` (LTS) | Angular 21 i `connect-mongo` 6 go wspierają. |
| Podział pracy | 4 milestone'y, każdy osobny commit | Patrz niżej. |

### Dlaczego milestone'y, a nie jedno wdrożenie

Każdy etap jest mały, da się go sprawdzić i wytłumaczyć osobno, a po każdym
aplikacja działa. Jeśli coś się zepsuje, wiadomo, który krok winny. M1–M3 da
się sprawdzić w zwykłym dev (bez nginx), więc do M4 wchodzimy z działającym
backendem i frontendem, a w M4 zostaje „tylko" opakowanie w kontenery.

## Milestone 1 – Mongo w kontenerze (dev)

Cel: Mongo z hasłem w Dockerze; backend i frontend dalej na hoście.

Pliki:

- **`docker-compose.yml`** (nowy, katalog główny) – na razie tylko usługa
  `mongo`:
  - obraz `mongo:8`, `restart: unless-stopped`,
  - `environment`: `MONGO_INITDB_ROOT_USERNAME`, `MONGO_INITDB_ROOT_PASSWORD`,
    `MONGO_APP_USER`, `MONGO_APP_PASSWORD`, `MONGO_APP_DB` (wartości z `.env`),
  - `ports: "127.0.0.1:27017:27017"` (tylko host, nie LAN),
  - wolumeny: `mongo-data:/data/db`, `./mongo/init:/docker-entrypoint-initdb.d:ro`,
    `./seed:/seed:ro`,
  - `healthcheck`: `mongosh --quiet --eval "db.adminCommand('ping')"`.
- **`mongo/init/create-app-user.js`** (nowy) – kilka linijek:
  `db.getSiblingDB(MONGO_APP_DB).createUser(...)` z rolą `readWrite` tylko na
  tej bazie, dane z `process.env`. Skrypt w `.js`, nie `.sh` (brak problemu z
  końcami linii CRLF na Windowsie).
  **Uwaga:** skrypty z `docker-entrypoint-initdb.d` uruchamiają się tylko przy
  pustym wolumenie (pierwszy start). Zmiana hasła później = ręcznie albo
  `docker compose down -v` (kasuje dane).
- **`.env.example`** (nowy, katalog główny) – zmienne dla compose: hasła Mongo,
  później też `SESSION_SECRET`. Sprawdzić, że `.env` jest w `.gitignore`.
- **`seed/import.js`** (nowy) – obecna jednolinijkowa komenda z README jako
  plik skryptu `mongosh`. Wywołanie:
  `docker compose exec mongo mongosh -u <root> -p --authenticationDatabase admin /seed/import.js`
  (`-p` bez wartości → hasło wpisywane ręcznie, nie ląduje w historii).
  Do sprawdzenia przy wdrożeniu: ścieżka do `data.json` w skrypcie (w
  kontenerze `/seed/data.json`).
- **`backend/.env.example`** – `MONGODB_URI` z użytkownikiem aplikacji:
  `mongodb://<user>:<hasło>@localhost:27017/project?authSource=project`.
- **README** – sekcja „MongoDB": start `docker compose up -d mongo`, nowy
  sposób importu seeda, opis obu plików `.env` (główny dla Dockera,
  `backend/.env` dla backendu na hoście).

Sprawdzenie: `docker compose up -d mongo`, import seeda, `npm run dev` +
`npm start`, logowanie `admin`/`haslo123` działa. Połączenie bez hasła
(`mongosh mongodb://localhost:27017/project` → `db.entry.find()`) jest odrzucane.

## Milestone 2 – jeden origin (prefiks `/api`, proxy w dev, bez CORS)

Cel: frontend woła względne `/api/...`; w dev robi to proxy `ng serve`.

Backend:

- `backend/routes/tools.js` – `/check` → `/api/check`.
- `backend/server.js` – usunąć `cors` (`require`, `app.use(cors(...))` i
  funkcję `isAllowedLanOrigin`). Zależność `cors` usunąć z `package.json`
  (`npm uninstall cors`).
- Poprawić komentarz w `backend/routes/security.js` (wspomina `/check`).
- Testy backendu: poprawić, jeśli któryś odwołuje się do `/check`.

Frontend:

- 4 serwisy (`user.ts`, `entry.ts`, `category.ts`, `activity-log.ts`):
  `const API_URL = ''` zamiast `` `http://${window.location.hostname}:3000` ``
  (pusty = „ten sam serwer, z którego przyszedł frontend"); `/check` →
  `/api/check`. `withCredentials` zostaje (nie szkodzi, mniejszy diff).
- Specy serwisów i `session.interceptor.spec.ts`: oczekiwane adresy bez
  `http://localhost:3000`.
- **`frontend/proxy.conf.json`** (nowy): `/api` → `http://localhost:3000`;
  w `angular.json` w `serve.options` dodać `"proxyConfig": "proxy.conf.json"`.
- `frontend/src/index.html` – w CSP usunąć `http://localhost:3000 http://*:3000`
  z `img-src` i `connect-src` (zostaje `'self'`).

Docs:

- `docs/api/openapi.yaml` – ścieżka `/check` → `/api/check`; `servers.url`
  na adres frontendu z proxy (`http://localhost:4200`).
- `docs/api/paths/auth.yaml` – jeśli opis wspomina adres, poprawić.
- README – frontend łączy się z backendem przez proxy (`localhost:4200`).

Sprawdzenie: dev działa przez `http://localhost:4200` (logowanie, wpisy,
upload i wyświetlenie obrazu); w DevTools żądania idą na `:4200/api/...`;
`npm test` w backendzie, `npm run build` i `npm test -- --watch=false` we
frontendzie.

## Milestone 3 – sesje w Mongo (`connect-mongo`)

Cel: restart backendu nie wylogowuje użytkowników.

- `npm install connect-mongo` w `backend/` (wersja 6, wspiera `require` i
  sterownik `mongodb` 7).
- `backend/server.js` – w `session({...})` dodać jedną opcję:
  `store: MongoStore.create({ client, dbName: process.env.MONGODB_DBNAME })`,
  gdzie `client` to istniejący klient z `db.js` (już importowany niżej w
  pliku – przenieść `require("./db")` wyżej). Do sprawdzenia przy wdrożeniu:
  dokładny kształt eksportu (`require("connect-mongo")` vs `.default`).
- Sesje lądują w kolekcji `sessions`; wygasłe usuwa sam Mongo (indeks TTL
  tworzony przez `connect-mongo`, czas z `maxAge` ciasteczka).
- `seed/SCHEMA.md` / README – jedno zdanie o kolekcji `sessions` (tworzona
  automatycznie, seed jej nie dotyka).

Sprawdzenie: zalogować się, zrestartować backend (`rs` w nodemonie),
odświeżyć stronę → dalej zalogowany. W bazie widać dokument w `sessions`;
po wylogowaniu znika.

## Milestone 4 – produkcja: obrazy Dockera, nginx, pełny compose

Cel: `docker compose up -d --build` uruchamia całość w LAN.

Backend:

- **`backend/Dockerfile`**: `node:24-alpine`, `NODE_ENV=production`,
  `npm ci --omit=dev`, kopiowanie kodu, utworzenie `uploads` z właścicielem
  `node` (żeby wolumen był zapisywalny), `USER node`, `CMD ["node", "server.js"]`.
  Do sprawdzenia: czy `bcrypt` instaluje się na Alpine bez kompilacji; jeśli
  nie – `node:24-slim`.
- **`backend/.dockerignore`**: `node_modules`, `.env`, `uploads`, `*.test.js`.
- `backend/server.js`:
  - `app.set("trust proxy", 1)` – Express bierze IP klienta z nagłówka
    `X-Forwarded-For`, który dopisuje nginx (inaczej rate limit byłby jeden
    wspólny dla wszystkich),
  - `secure: process.env.COOKIE_SECURE === "true"` zamiast `secure: false`.
- `backend/.env.example` – `COOKIE_SECURE=false`.

Frontend + nginx:

- **`frontend/Dockerfile`** (wieloetapowy): etap `node:24-alpine` – `npm ci`,
  `npm run build`; etap `nginx:alpine` – kopiuje `dist/project/browser` do
  `/usr/share/nginx/html` i `nginx.conf`.
- **`frontend/.dockerignore`**: `node_modules`, `dist`, `.angular`.
- **`frontend/nginx.conf`** – jeden `server`, ok. 20 linijek:
  - `listen 80;`, `server_tokens off;`,
  - `client_max_body_size 3m;` (obraz do 2 MB + zapas),
  - `location /api/ { proxy_pass http://backend:3000; ... }` z nagłówkami
    `Host`, `X-Forwarded-For`, `X-Forwarded-Proto` (bez ukośnika na końcu
    `proxy_pass` → ścieżka nie jest obcinana),
  - `location / { try_files $uri $uri/ /index.html; }` (odświeżenie
    podstrony Angulara).

Compose:

- `docker-compose.yml` – dodać usługi:
  - `backend`: `build: ./backend`, zmienne (`MONGODB_URI` z hostem `mongo`,
    `MONGODB_DBNAME`, `SESSION_SECRET`, `COOKIE_NAME`, `COOKIE_SECURE`),
    wolumen `uploads:/app/uploads`,
    `depends_on: mongo: condition: service_healthy`, **bez `ports`**,
  - `nginx`: `build: ./frontend`, `ports: "80:80"`, `depends_on: backend`,
  - obie z `restart: unless-stopped`.
- `.env.example` (główny) – dopisać `SESSION_SECRET`, `COOKIE_NAME`,
  `COOKIE_SECURE`.

README – nowa sekcja „Uruchomienie w Dockerze (LAN)": `.env`, `docker compose
up -d --build`, import seeda, adres `http://<IP-hosta>/`, aktualizacja
(`docker compose up -d --build` po zmianach), logi (`docker compose logs`).

Sprawdzenie:

1. Z hosta i z innego urządzenia w LAN: logowanie, CRUD, upload i podgląd
   obrazu, odświeżenie podstrony.
2. `http://<IP-hosta>:3000` i `<IP-hosta>:27017` z innego urządzenia – brak
   połączenia.
3. `docker compose restart` → dane, obrazy i sesja zostają.
4. **Prawdziwe IP klienta:** wejść z innego urządzenia i sprawdzić
   `docker compose logs nginx` – czy widać IP tego urządzenia, czy adres
   bramki Dockera (np. `172.x` / `192.168.65.x`). Docker Desktop na Windows
   może podmieniać adres źródłowy; wtedy rate limit działa jak jeden wspólny
   licznik. **To punkt decyzyjny** – nie naprawiać na zgadywanie, tylko
   pokazać wynik użytkownikowi i wtedy wybrać rozwiązanie.

## Znane ograniczenia (świadomie zostawione)

- Docker Desktop startuje dopiero po zalogowaniu użytkownika Windows –
  użytkownik uruchamia aplikację ręcznie, to mu wystarcza.
- Port 80 może być zajęty (np. IIS) – wtedy zmienić mapowanie w compose.
- Jeśli inne urządzenia nie widzą aplikacji – sprawdzić Zaporę Windows
  (ruch przychodzący na port 80).
- `trust proxy` jest ustawiony też w dev, gdzie backend nie stoi za nginx;
  w dev to bez znaczenia.
- Dev i Docker na tej samej maszynie używają tego samego wolumenu Mongo
  (tych samych danych).

## Na później (poza tym planem)

- HTTPS z certyfikatem self-signed (`COOKIE_SECURE=true`, przekierowanie
  80 → 443).
- `X-Accel-Redirect` dla obrazów, backup Mongo (`mongodump`), gzip i cache
  statycznych plików w nginx.
