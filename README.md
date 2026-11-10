# pawdesk

Aplikacja składa się z frontendu Angular i backendu Express. Służy do rejestrowania zgłoszeń, śledzenia ich statusu oraz prowadzenia rozmów przy zgłoszeniach.

## Uruchomienie

### Backend

W katalogu `backend`:

```bash
npm install
```

Utwórz plik `.env` na podstawie `.env.example`, ustawiając dane MongoDB oraz `SESSION_SECRET`, a następnie uruchom:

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

Frontend działa na `http://localhost:4200`.

## Najważniejsze endpointy

| Metoda | Endpoint | Opis |
|---|---|---|
| POST | `/api/registration` | Rejestracja użytkownika |
| POST | `/api/login` | Logowanie i utworzenie sesji |
| POST | `/api/password-reset` | Prośba o nowe hasło (czeka na akceptację administratora) |
| POST | `/api/logout` | Wylogowanie i usunięcie sesji |
| POST | `/api/admin/users/:id/password-request/approve` | Akceptacja prośby o zmianę hasła (administrator) |
| POST | `/api/admin/users/:id/password-request/reject` | Odrzucenie prośby o zmianę hasła (administrator) |
| GET | `/check` | Sprawdzenie bieżącej sesji |
| GET | `/api/me` | Pobranie danych zalogowanego użytkownika |
| GET | `/api/admin` | Chroniony przykład trasy administratora |
| GET | `/api/entries` | Pobranie wpisów |
| POST | `/api/entry` | Dodanie wpisu |
| PUT | `/api/entry/:id` | Edycja wpisu |
| DELETE | `/api/entry/:id` | Usunięcie wpisu |
| GET | `/api/entry/:id/messages` | Pobranie wiadomości wpisu |
| POST | `/api/entry/:id/messages` | Dodanie wiadomości |
| PUT | `/api/entry/:id/messages/:messageId` | Edycja wiadomości |
| DELETE | `/api/entry/:id/messages/:messageId` | Usunięcie wiadomości |

Operacje wymagające zalogowania korzystają z cookie sesyjnego.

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

Połączenie jest skonfigurowane w `backend/db.js`. Aktualne dane wpisów są przechowywane w kolekcji `entry`, a konta w kolekcji `users`. Prośba o zmianę hasła jest zapisana w koncie jako `pendingPassword` (hash bcrypt); pole znika po decyzji administratora.

### Import danych startowych (seed)

Plik `seed/data.json` zawiera dane kolekcji `users`, `categories`, `entry` i `messages` (opis pól w `seed/SCHEMA.md`). Plik jest w formacie MongoDB Extended JSON i ma postać jednego obiektu z czterema tablicami, więc `mongoimport` nie wczyta go bezpośrednio. Zaimportuj go przez `mongosh` (musi być zainstalowany) z głównego katalogu projektu:

```bash
mongosh "mongodb://localhost:27017/project" --eval "const d=EJSON.parse(require('fs').readFileSync('seed/data.json','utf8')); for (const name in d) { db.getCollection(name).deleteMany({}); db.getCollection(name).insertMany(d[name]); print(name + ': ' + d[name].length); }"
```

Adres i nazwa bazy (`project`) muszą być takie same jak `MONGODB_URI` i `MONGODB_DBNAME` w `backend/.env`. **Uwaga:** polecenie czyści te cztery kolekcje przed wstawieniem danych, więc usuwa dotychczasowe wpisy, konta, kategorie i wiadomości.

Konta z seeda: `admin` (rola `admin`) i `jan` (rola `user`), oba z hasłem `haslo123`.

## Testy

```bash
cd backend
npm test

cd ../frontend
npm test -- --watch=false
npm run build
```
