# pawdesk

Aplikacja składa się z frontendu Angular i backendu Express. Służy do rejestrowania zgłoszeń, śledzenia ich statusu oraz prowadzenia rozmów przy zgłoszeniach.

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

## MongoDB

Połączenie jest skonfigurowane w `backend/db.js`. Aktualne dane wpisów są przechowywane w kolekcji `entry`, a konta w kolekcji `users`. Prośba o zmianę hasła jest zapisana w koncie jako `pendingPassword` (hash bcrypt); pole znika po decyzji administratora. Sesje zalogowanych użytkowników są zapisywane w kolekcji `sessions` (tworzy ją automatycznie `connect-mongo`, seed jej nie dotyka), dzięki czemu restart backendu nie wylogowuje użytkowników.

### Uruchomienie MongoDB (Docker)

MongoDB działa w kontenerze (wymaga Docker Desktop), zdefiniowanym w `docker-compose.yml`. Są dwa pliki `.env`:

- główny `.env` (z `.env.example`) – dane dla Dockera: hasło administratora Mongo oraz użytkownik, hasło i nazwa bazy aplikacji,
- `backend/.env` (z `backend/.env.example`) – ustawienia backendu; `MONGODB_URI` musi zawierać tego samego użytkownika i hasło aplikacji co główny `.env`.

Z głównego katalogu projektu:

```bash
docker compose up -d mongo
```

Port `27017` jest dostępny tylko z tego komputera (`127.0.0.1`), nie z sieci. Dane leżą w wolumenie Dockera `mongo-data`, więc restart kontenera ich nie usuwa. Użytkownik aplikacji (dostęp tylko do bazy `project`) tworzy się tylko przy pierwszym starcie, na pustym wolumenie; zmiana haseł później wymaga ręcznej zmiany w Mongo albo usunięcia danych (`docker compose down -v`).

### Import danych startowych (seed)

Plik `seed/data.json` zawiera dane kolekcji `users`, `categories`, `entry`, `messages` i `logs` (opis pól w `seed/SCHEMA.md`). Plik jest w formacie MongoDB Extended JSON i ma postać jednego obiektu z pięcioma tablicami, więc `mongoimport` nie wczyta go bezpośrednio. Skrypt `seed/import.js` importuje go przez `mongosh` wewnątrz kontenera (nie trzeba nic instalować). Z głównego katalogu projektu:

```bash
docker compose exec mongo mongosh -u root -p --authenticationDatabase admin /seed/import.js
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
