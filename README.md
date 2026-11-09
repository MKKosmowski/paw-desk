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

Plik `seed/data.json` oraz instrukcja jego importu do MongoDB zostaną dodane w ramach kolejnego etapu prac opisanych w `ROADMAP.md`.

## Testy

```bash
cd backend
npm test

cd ../frontend
npm test -- --watch=false
npm run build
```
