# pawdesk

[English version](README.md)

Aplikacja składa się z frontendu Angular i backendu Express. Służy do rejestrowania zgłoszeń, śledzenia ich statusu oraz prowadzenia rozmów przy zgłoszeniach.

![Dashboard aplikacji](screenshot.png)

## Uruchomienie

### Backend

W katalogu `backend`:

```bash
npm install
```

Najpierw uruchom MongoDB (sekcja [MongoDB](#mongodb)). Utwórz plik `.env` na podstawie `.env.example`, ustawiając `MONGODB_URI` (użytkownik i hasło aplikacji z głównego `.env`) oraz `SESSION_SECRET`, a następnie uruchom:

```bash
npm run dev
```

Backend działa na `http://localhost:3000`.

### Frontend

W katalogu `frontend`:

```bash
npm install
npm start
```

Frontend działa na `http://localhost:4200`. Żądania `/api/...` serwer `ng serve` przekazuje do backendu (`localhost:3000`) według `frontend/proxy.conf.json`, więc aplikację otwieraj zawsze przez `http://localhost:4200`.

### Uruchomienie w Dockerze (LAN)

Cała aplikacja (nginx z frontendem, backend, MongoDB) uruchamia się jedną komendą. W głównym `.env` (z `.env.example`) ustaw hasła Mongo oraz `SESSION_SECRET` (backend w kontenerze nie używa `backend/.env`). Z głównego katalogu projektu:

```bash
docker compose up -d --build
```

Potem zaimportuj dane startowe (sekcja [Import danych startowych](#import-danych-startowych-seed)) i otwórz `https://<IP-komputera>:8444/` (certyfikat jest samopodpisany, więc przeglądarka ostrzeże, dopóki go nie zaimportujesz – sekcja [Certyfikat HTTPS](#certyfikat-https)).

- Na zewnątrz dostępny jest tylko nginx (port 8444). Backend (`:3000`) i MongoDB w sieci LAN nie są wystawione; nginx przekazuje `/api/...` do backendu w wewnętrznej sieci Dockera.
- Dane (`mongo-data`) i obrazy z uploadu (`uploads`) leżą w wolumenach Dockera, więc restart kontenerów ich nie usuwa. Sesje są w Mongo, więc użytkownicy też zostają zalogowani.
- Po zmianach w kodzie uruchom ponownie `docker compose up -d --build`. Logi: `docker compose logs -f`.
- Jeśli inny komputer nie widzi aplikacji, sprawdź zaporę (ruch przychodzący na port 8444/tcp). Jeśli port 8444 jest zajęty, zmień mapowanie `ports` usługi `nginx` w `docker-compose.yml`.
- HTTPS: nginx nasłuchuje na `443` w kontenerze z certyfikatem z `certs/`. Przy HTTPS ustaw w `.env` `COOKIE_SECURE=true` (bez HTTPS ciasteczko z `true` nie działa).
- Produkcyjny compose uruchamia też Elasticsearch, Kibanę i Filebeat (ok. 2,2 GB RAM więcej) – opis w sekcji [Monitoring](#monitoring-elasticsearch--kibana).

### Certyfikat HTTPS

Certyfikat samopodpisany generuje się raz, na serwerze, w folderze `certs/` (folder musi być w `.gitignore`, a klucz `server.key` zostaje tylko na serwerze). W tym folderze (zamiast `<IP-serwera>` wpisz adres IP serwera):

```bash
openssl req -x509 -newkey rsa:2048 -nodes -sha256 -days 365 \
  -keyout server.key -out server.crt \
  -subj "/CN=<IP-serwera>" \
  -addext "subjectAltName=IP:<IP-serwera>" \
  -addext "basicConstraints=critical,CA:TRUE" \
  -addext "keyUsage=critical,digitalSignature,keyCertSign" \
  -addext "extendedKeyUsage=serverAuth"
```

Potem uprawnienia: `sudo chown root:root server.key && sudo chmod 600 server.key && chmod 644 server.crt`. Plik `server.crt` zaimportuj jako zaufany urząd certyfikacji na komputerze/telefonie (Firefox ma własny magazyn certyfikatów). Po zmianie certyfikatu: `docker compose restart nginx`.

### Wdrożenie na serwer

Sugerowana ścieżka: skopiuj zawartość repozytorium na serwer z Dockerem (np. `git clone` albo archiwum z `git archive HEAD` przesłane przez `scp`), umieść w katalogu projektu plik `.env` (na podstawie `.env.example`) oraz folder `certs/` z certyfikatem (sekcja [Certyfikat HTTPS](#certyfikat-https)), a następnie w tym katalogu uruchom `docker compose up -d --build`. Przy kolejnych wdrożeniach podmień pliki projektu (bez `.env` i `certs/`) i ponownie uruchom tę komendę – dane w wolumenach Dockera zostają.

### Monitoring (Elasticsearch + Kibana)

Tylko w `docker-compose.yml` (nie w dev). Docker wysyła logi kontenerów `mongo`, `backend` i `nginx` (sterownik `syslog`, UDP) do Filebeata, ten zapisuje je w Elasticsearch, a przegląda się je w Kibanie. Backend i nginx logują JSON (zapytania HTTP, błędy, akcje użytkowników).

- Wymaganie hosta (jednorazowo): `sudo sysctl -w vm.max_map_count=262144` oraz wpis `vm.max_map_count=262144` w `/etc/sysctl.d/`.
- Kibana nasłuchuje tylko na `127.0.0.1:5601` serwera. Wejście przez tunel SSH:

  ```bash
  ssh -L 5601:localhost:5601 <użytkownik>@<IP-serwera>
  ```

  potem w przeglądarce `http://localhost:5601` (pierwszy start Kibany może trwać kilka minut).
- Pierwsze kroki: Discover → utwórz data view `filebeat-*` (pole czasu `@timestamp`). Kontener jest w polu `log.syslog.appname`, pola aplikacji w `app.*` (np. `app.status >= 500`, `app.message : "activity"`).
- Retencja: 7 dni (polityka ILM `filebeat`).
- Diagnostyka: `docker compose logs filebeat`, `docker compose ps`.

## Dokumentacja API

Pełna dokumentacja endpointów (OpenAPI/Swagger) znajduje się w [`docs/api/openapi.yaml`](docs/api/openapi.yaml). Trasy są opisane w plikach `docs/api/paths/`, a wspólne schematy w `docs/api/components.yaml`. Operacje wymagające zalogowania korzystają z cookie sesyjnego.

Obrazy dołączone do zgłoszeń (PNG/JPEG do 2 MB) backend zapisuje w katalogu `backend/uploads/`. Katalog tworzy się sam przy starcie i jest w `.gitignore`; endpointy obrazu są opisane w dokumentacji API.

Podgląd w przeglądarce (bez dodawania zależności do projektu) – polecenie generuje statyczny plik HTML, który należy otworzyć w przeglądarce. Z głównego katalogu projektu:

```bash
npx @redocly/cli build-docs docs/api/openapi.yaml -o docs/api/redoc-static.html
```

## Format wpisu

Wpis zawiera między innymi:

```json
{
  "userId": "id-użytkownika",
  "title": "Problem z logowaniem",
  "description": "Opis problemu",
  "category": "account",
  "status": "open",
  "createdAt": "2026-11-03T08:00:00.000Z"
}
```

Pełny opis pól wszystkich kolekcji (`users`, `categories`, `entry`, `messages`, `logs`), w tym format konta użytkownika, jest w [`seed/SCHEMA.md`](seed/SCHEMA.md).

## MongoDB

Połączenie jest skonfigurowane w `backend/db.js`. Aktualne dane wpisów są przechowywane w kolekcji `entry`, a konta w kolekcji `users`. Prośba o zmianę hasła jest zapisana w koncie jako `pendingPassword` (hash bcrypt); pole znika po decyzji administratora. Sesje zalogowanych użytkowników są zapisywane w kolekcji `sessions` (tworzy ją automatycznie `connect-mongo`, seed jej nie dotyka), dzięki czemu restart backendu nie wylogowuje użytkowników.

### Uruchomienie MongoDB (Docker)

Do pracy lokalnej MongoDB działa w kontenerze (wymaga Docker Desktop) zdefiniowanym w `docker-compose.dev.yml` – jest tam tylko Mongo, a backend i frontend uruchamiasz poza Dockerem (hot reload). `docker-compose.yml` to wersja produkcyjna (cała aplikacja). Są dwa pliki `.env`:

- główny `.env` (z `.env.example`) – dane dla Dockera: hasło administratora Mongo oraz użytkownik, hasło i nazwa bazy aplikacji,
- `backend/.env` (z `backend/.env.example`) – ustawienia backendu; `MONGODB_URI` musi zawierać tego samego użytkownika i hasło aplikacji co główny `.env`.

Z głównego katalogu projektu:

```bash
docker compose -f docker-compose.dev.yml up -d
```

Port `27017` jest dostępny tylko z tego komputera (`127.0.0.1`), nie z sieci (w wersji produkcyjnej nie jest wystawiony wcale). Dane leżą w wolumenie Dockera `mongo-data`, więc restart kontenera ich nie usuwa. Użytkownik aplikacji (dostęp tylko do bazy `project`) tworzy się tylko przy pierwszym starcie, na pustym wolumenie; zmiana haseł później wymaga ręcznej zmiany w Mongo albo usunięcia danych (`docker compose -f docker-compose.dev.yml down -v`).

### Import danych startowych (seed)

Plik `seed/data.json` zawiera dane kolekcji `users`, `categories`, `entry`, `messages` i `logs` (opis pól w `seed/SCHEMA.md`). Plik jest w formacie MongoDB Extended JSON i ma postać jednego obiektu z pięcioma tablicami, więc `mongoimport` nie wczyta go bezpośrednio. Skrypt `seed/import.js` importuje go przez `mongosh` wewnątrz kontenera (nie trzeba nic instalować). Z głównego katalogu projektu (w wersji produkcyjnej pomiń `-f docker-compose.dev.yml`):

```bash
docker compose -f docker-compose.dev.yml exec mongo mongosh -u root -p --authenticationDatabase admin /seed/import.js
```

`-u` to nazwa administratora z głównego `.env` (`MONGO_INITDB_ROOT_USERNAME`); hasło (`MONGO_INITDB_ROOT_PASSWORD`) wpisz po prośbie, żeby nie zostało w historii poleceń. **Uwaga:** skrypt czyści te pięć kolekcji przed wstawieniem danych, więc usuwa dotychczasowe wpisy, konta, kategorie, wiadomości i logi.

Konta z seeda: `admin` (rola `admin`) i `jan` (rola `user`), oba z hasłem `haslo123`.

## Testy

```bash
cd backend
npm test

cd ../frontend
npm test -- --watch=false
npm run build
```