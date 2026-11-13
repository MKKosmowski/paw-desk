# Schemat `seed/data.json`

Plik zawiera dane pięciu kolekcji MongoDB. Każdy klucz najwyższego poziomu to
**dokładna nazwa kolekcji** w bazie:

| Klucz w pliku | Kolekcja w MongoDB | Wymagana liczba rekordów |
|---------------|--------------------|--------------------------|
| `users`       | `users`            | min. 2 (co najmniej 1 `admin` i 1 `user`) |
| `categories`  | `categories`       | min. 2 |
| `entry`       | `entry`            | **min. 100** (wymaganie z `projekt.md`) |
| `messages`    | `messages`         | min. 2 |
| `logs`        | `logs`             | min. 10 (wszystkie trzy `targetType`) |

> Kolekcja z wpisami nazywa się w kodzie backendu `entry` (liczba pojedyncza),
> nie `entries` — import musi użyć tej samej nazwy.

## Format wartości (MongoDB Extended JSON)

Zwykły JSON nie ma typów `ObjectId` i `Date`, więc zapisujemy je tak:

| Typ w bazie | Zapis w pliku |
|-------------|---------------|
| `ObjectId`  | `{ "$oid": "650000000000000000000001" }` (24 znaki hex) |
| `Date`      | `{ "$date": "2026-11-03T08:00:00.000Z" }` (ISO 8601, UTC) |

**Uwaga – ważne dla działania aplikacji.** Backend zapisuje niektóre
identyfikatory jako **zwykły string**, a inne jako `ObjectId`. Seed musi to
odzwierciedlać, bo inaczej filtry w zapytaniach nic nie znajdą:

| Pole | Typ | Zapis |
|------|-----|-------|
| `_id` (wszędzie) | ObjectId | `{ "$oid": "..." }` |
| `entry.userId` | **string** | `"650000000000000000000002"` |
| `entry.closedBy` | **string** | `"650000000000000000000002"` |
| `messages.userId` | **string** | `"650000000000000000000002"` |
| `messages.entryId` | **ObjectId** | `{ "$oid": "..." }` |
| `logs.userId` | **string** | `"650000000000000000000001"` |
| `logs.targetId` | **string** | `"650000000000000000000201"` |

## Pola kolekcji

### `users`

| Pole | Typ | Wymagane | Opis / zasady |
|------|-----|----------|---------------|
| `_id` | ObjectId | tak | Unikalne; do niego odwołują się `entry.userId` i `messages.userId` (jako string). |
| `firstname` | string | tak | Imię, 1–100 znaków. |
| `lastname` | string | tak | Nazwisko, 1–100 znaków. |
| `login` | string | tak | **Unikalny**, 1–100 znaków. |
| `password` | string | tak | **Hash bcrypt** (zaczyna się od `$2b$10$`), nigdy jawne hasło. |
| `role` | string | tak | `"user"` albo `"admin"`. |
| `createdAt` | Date | tak | Data utworzenia konta. |
| `updatedAt` | Date | tak | Data ostatniej zmiany (na start = `createdAt`). |
| `pendingPassword` | string | nie | Hash bcrypt nowego hasła czekającego na akceptację admina. Dodaj tylko, jeśli chcesz pokazać przykładową prośbę o reset hasła. |

Hash wygenerujesz w katalogu `backend/`:

```bash
node -e "require('bcrypt').hash('haslo123', 10).then(console.log)"
```

Konta z przykładowych rekordów (`admin`, `jan`) mają hasło `haslo123`.

### `categories`

| Pole | Typ | Wymagane | Opis / zasady |
|------|-----|----------|---------------|
| `_id` | ObjectId | tak | |
| `name` | string | tak | Nazwa kategorii, 1–100 znaków. |
| `normalizedName` | string | tak | `name` zapisane małymi literami. **Unikalne** (duplikaty są odrzucane z 409). |
| `createdAt` | Date | tak | |
| `updatedAt` | Date | tak | |

### `entry` (wpisy / zgłoszenia)

| Pole | Typ | Wymagane | Opis / zasady |
|------|-----|----------|---------------|
| `_id` | ObjectId | tak | |
| `userId` | string | tak | `_id` autora z kolekcji `users` (jako string). Rozdziel wpisy między różnych użytkowników. |
| `title` | string | tak | 1–200 znaków. |
| `description` | string | tak | Niepusty opis. |
| `category` | string | tak | Musi być równe (bez względu na wielkość liter) `normalizedName` jednej z kategorii w `categories`. |
| `status` | string | tak | `"open"`, `"in_progress"` albo `"closed"`. Zróżnicuj stany. |
| `createdAt` | Date | tak | Data utworzenia (rozrzuć daty). |
| `updatedAt` | Date | nie | Data ostatniej edycji. |
| `closedAt` | Date | nie | Tylko dla `status: "closed"` – kiedy zamknięto. |
| `closedBy` | string | nie | Tylko dla `status: "closed"` – `_id` użytkownika, który zamknął (string). |
| `image` | object | nie | Obraz dołączony do zgłoszenia: `{fileName, mimeType, size, uploadedAt}`. Ustawia go tylko backend przy wgraniu pliku (plik leży w `backend/uploads/`), więc **seed go nie zawiera**. |

### `messages`

| Pole | Typ | Wymagane | Opis / zasady |
|------|-----|----------|---------------|
| `_id` | ObjectId | tak | |
| `entryId` | **ObjectId** | tak | `_id` wpisu z kolekcji `entry`. |
| `userId` | string | tak | `_id` autora wiadomości z `users` (jako string). |
| `content` | string | tak | 1–2000 znaków. |
| `isEntryAuthor` | boolean | tak | `true`, gdy `messages.userId` == `entry.userId` wpisu, którego dotyczy wiadomość. |
| `createdAt` | Date | tak | Nie wcześniej niż `entry.createdAt`. |

### `logs` (logi aktywności)

| Pole | Typ | Wymagane | Opis / zasady |
|------|-----|----------|---------------|
| `_id` | ObjectId | tak | |
| `userId` | string | tak | `_id` osoby, która wykonała akcję (jako string). |
| `userLogin` | string | tak | Login tej osoby w chwili akcji (kopia – log ma być czytelny po usunięciu konta). |
| `targetType` | string | tak | `"user"`, `"entry"` albo `"category"`. |
| `action` | string | tak | `register`, `create`, `update`, `delete`, `close`, `password_request`, `password_approve` albo `password_reject`. |
| `targetId` | string | tak | `_id` obiektu, którego dotyczy akcja (jako string). Może wskazywać obiekt już usunięty. |
| `details` | string | tak | Krótki opis po polsku (może być pusty). |
| `createdAt` | Date | tak | Kiedy wykonano akcję; nie wcześniej niż utworzenie obiektu. |

## Zasady spójności

- Każde `entry.userId`, `entry.closedBy` i `messages.userId` wskazuje na
  istniejący `users._id`.
- Każde `entry.category` istnieje w `categories`.
- Każde `messages.entryId` wskazuje na istniejący `entry._id`.
- `_id` w obrębie jednej kolekcji nie mogą się powtarzać. W przykładach użyto
  końcówek: `…0xx` użytkownicy, `…1xx` kategorie, `…2xx` wpisy,
  `…3xx` wiadomości, `…4xx` logi (24 znaki hex, np. `650000000000000000000201`).
- Wpis ze `status: "closed"` ma `closedAt` i `closedBy`.
- `logs.userId` wskazuje na istniejące konto albo na konto usunięte (wtedy
  `userLogin` i `details` wyjaśniają, kogo dotyczy). To samo dotyczy
  `logs.targetId` – log nie wymaga, żeby obiekt nadal istniał.
