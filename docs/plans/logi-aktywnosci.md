# Plan: logi aktywności

Plan dla funkcji „Logi aktywności" z `todo.md`. Napisany tak, żeby mógł go
podjąć inny agent bez czytania wcześniejszej rozmowy. Przed implementacją
przeczytaj `CLAUDE.md` i `AGENTS.md` (prosty kod, styl jak w projekcie, bez
nowych zależności, docs API aktualizowane razem z backendem).

Status: **zaimplementowane** (backend, docs API, seed, frontend, testy). Zostało ręczne sprawdzenie z prawdziwą bazą (krok 6 w „Kolejności pracy"). Sekcja „Decyzje" zawiera
zakres zaproponowany użytkownikowi. Jeśli w `todo.md` lub w rozmowie użytkownik
go zmienił, wersja użytkownika wygrywa.

## User story

Jako **administrator** chcę widzieć w panelu listę zmian w systemie (kto, co,
kiedy i na czym), aby móc sprawdzić, kto np. usunął wpis, zmienił konto albo
kategorię.

Kryteria akceptacji:

1. Każda udana operacja z katalogu akcji (niżej) zapisuje jeden dokument w
   kolekcji `logs`. Operacja nieudana (400/403/404/409/500) nie zapisuje logu.
2. Błąd zapisu logu nie psuje głównej operacji (użytkownik dostaje normalną
   odpowiedź, błąd idzie do `console.error`).
3. `GET /api/admin/logs` zwraca logi od najnowszych, ze stronicowaniem i
   filtrem po typie obiektu. Zwykły użytkownik dostaje 403, niezalogowany 401.
4. W panelu administratora jest czwarta karta „Logi aktywności" z listą,
   filtrem i stronicowaniem, działająca na telefonie i w ciemnym motywie.
5. Log zostaje czytelny po usunięciu użytkownika/wpisu (login i opis są
   zapisane w logu, a nie dociągane z innych kolekcji).

## Decyzje (zakres)

| Obszar | Logować? | Uzasadnienie |
|--------|----------|--------------|
| Konto: rejestracja, dodanie/edycja/usunięcie przez admina, prośba o hasło, akceptacja/odrzucenie prośby | **tak** | „CRUD konta" – zmiany danych kont. |
| Wpisy: dodanie, edycja, usunięcie | **tak** | „CRUD wpisów". |
| Zamknięcie wpisu wiadomością (`closeEntry: true`) | **tak**, jako `entry` / `close` | To zmiana statusu wpisu, tylko inną drogą. Bez tego log wpisów miałby dziurę. |
| Kategorie: dodanie, zmiana nazwy, usunięcie | **tak** (rekomendacja) | Było w pierwotnym `todo.md`, robi to admin, a zmiana nazwy/usunięcie zmienia też wpisy. |
| Logowanie / wylogowanie | **nie** | Generuje najwięcej rekordów i zagłusza resztę; nieudane logowanie nie ma pewnego „aktora"; to log bezpieczeństwa, nie aktywności. |
| Wiadomości (dodanie/edycja/usunięcie) | **nie** | To treść rozmowy, bardzo dużo rekordów (302 w seedzie). Ewentualne rozszerzenie: log tylko usunięcia wiadomości przez admina. |
| Kto widzi logi | tylko **admin** | Endpoint pod `/api/admin`, już chroniony `authMiddleware`. |

## Model danych: kolekcja `logs`

Nazwa krótka, w stylu `users` / `entry` / `messages`.

| Pole | Typ | Opis |
|------|-----|------|
| `_id` | ObjectId | |
| `userId` | **string** | `_id` osoby, która wykonała akcję (jak `entry.userId`). |
| `userLogin` | string | Login tej osoby w chwili akcji (kopia – log ma działać po usunięciu konta). |
| `targetType` | string | `"user"`, `"entry"` albo `"category"`. |
| `action` | string | Patrz katalog akcji. |
| `targetId` | **string** | `_id` obiektu, którego dotyczy akcja. |
| `details` | string | Krótki opis po polsku (login, tytuł wpisu, nazwa kategorii). Może być `""`. |
| `createdAt` | Date | Kiedy. |

### Katalog akcji

| `targetType` | `action` | Plik / trasa | Aktor (`userId`, `userLogin`) | `targetId` | `details` (przykład) |
|---|---|---|---|---|---|
| user | `register` | `routes/user/registration.js` `POST /api/registration` | nowe konto (`insertedId`, login) | nowe konto | `"Rejestracja konta jan"` |
| user | `create` | `routes/user/router.js` `POST /` | admin z sesji | nowe konto | `"Dodano konto ewa (user)"` |
| user | `update` | `routes/user/router.js` `PUT /:id` | admin | edytowane konto | `"Zmieniono konto ewa"` (+ `", nowe hasło"` gdy podano hasło) |
| user | `delete` | `routes/user/router.js` `DELETE /:id` | admin | usunięte konto | `"Usunięto konto ewa"` |
| user | `password_request` | `routes/user/passwordReset.js` `POST /api/password-reset` | właściciel konta (znaleziony po loginie, bez sesji) | to konto | `"Prośba o zmianę hasła"` |
| user | `password_approve` | `routes/user/router.js` `POST /:id/password-request/approve` | admin | konto | `"Zaakceptowano zmianę hasła ewa"` |
| user | `password_reject` | `routes/user/router.js` `POST /:id/password-request/reject` | admin | konto | `"Odrzucono zmianę hasła ewa"` |
| entry | `create` | `routes/entries/addEntry.js` `POST /api/entry` | autor z sesji | nowy wpis | tytuł |
| entry | `update` | `routes/entries/entryById.js` `PUT /api/entry/:id` | autor lub admin | wpis | `"<tytuł> (status: in_progress)"` |
| entry | `delete` | `routes/entries/entryById.js` `DELETE /api/entry/:id` | autor lub admin | wpis | tytuł |
| entry | `close` | `routes/entries/messages.js` `POST /api/entry/:id/messages` gdy `closeEntry` | osoba zamykająca | wpis | tytuł |
| category | `create` | `routes/categories/router.js` `POST /` | admin | kategoria | nazwa |
| category | `update` | `routes/categories/router.js` `PUT /:id` | admin | kategoria | `"stara → nowa"` |
| category | `delete` | `routes/categories/router.js` `DELETE /:id` | admin | kategoria | nazwa |

W trasach za `requireLogin`/`authMiddleware` aktor to `req.session.user`
(ustawiany przez `requireLogin` przez `publicUser`, ma `id` i `login`).

## Backend

### 1. Helper `backend/utils/activityLog.js` (nowy)

Jedna funkcja, bez klas. Szkic:

```js
const {db} = require("../db");

async function logActivity({user, targetType, action, targetId, details}) {
    try {
        await db.collection("logs").insertOne({
            userId: String(user.id),
            userLogin: user.login,
            targetType,
            action,
            targetId: String(targetId),
            details: details ?? "",
            createdAt: new Date(),
        });
    } catch (err) {
        console.error("Nie udało się zapisać logu aktywności", err);
    }
}

module.exports = logActivity;
```

Wywołanie zawsze **po** udanej operacji, przed `return res.status(...)`:
`await logActivity({user: req.session.user, targetType: "entry", action: "delete", targetId: id, details: entry.title});`

### 2. Wpięcie w trasy (zmiany punktowe)

- `routes/user/registration.js`: zapamiętać wynik `insertOne`, potem
  `logActivity({user: {id: result.insertedId, login}, ...})`.
- `routes/user/passwordReset.js`: po `updateOne` – `user: {id: user._id, login: user.login}`.
- `routes/user/router.js`:
  - `POST /`: po `insertOne` (`result.insertedId`).
  - `PUT /:id`: po udanym `updateOne` (login z `userData.login`).
  - `DELETE /:id`: przed `deleteOne` dodać `findOne({_id: userId})`, żeby znać
    login (wzór: `DELETE` w `routes/categories/router.js`). 404, gdy brak.
  - `approve`: `user` jest już pobrany – użyć `user.login`.
  - `reject`: przed `updateOne` dodać `findOne({_id: userId, pendingPassword: {$exists: true}})`
    (jak w `approve`) albo zostawić `details: ""`. Rekomendacja: `findOne`, dla spójności.
- `routes/entries/addEntry.js`: zapamiętać `insertOne` → `insertedId`. Uwaga:
  ten handler ma `res.status(201)` poza `try` – log dodać wewnątrz `try` po insercie.
- `routes/entries/entryById.js`:
  - `PUT`: po udanym `updateOne` – tytuł z `entryData.title`, status z `req.body.status`.
  - `DELETE`: przed `deleteOne` dodać `findOne(filter)` (ten sam filtr z
    `userId` dla nie-admina), żeby znać tytuł; `null` → 404.
- `routes/entries/messages.js` `POST`: w bloku `if (messageData.closeEntry)` po
  `updateOne` – `action: "close"`, `details: entry.title`.
- `routes/categories/router.js`: `POST` (po `insertOne`), `PUT`
  (`currentCategory.name → categoryData.name`), `DELETE` (`category.name`).

### 3. Endpoint listy `backend/routes/logs/router.js` (nowy)

- `GET /` (montowany jako `/api/admin/logs`).
- Query: `page` (domyślnie 1), `limit` (domyślnie 20, max 50),
  `targetType` (opcjonalny: `user` | `entry` | `category`). Inne wartości → 400
  `"Nieprawidłowe parametry listy logów"`.
- Sortowanie stałe: `createdAt` malejąco (bez parametru `sort` – YAGNI).
- Odpowiedź: `{logs: [...], pagination: {page, limit, total, totalPages}}`,
  `_id` zamienione na string (jak `toPublicCategory`).
- Parsowanie parametrów: skopiować `parsePositiveInteger` i uprościć
  `parseListOptions` z `routes/categories/router.js` (projekt trzyma te funkcje
  w każdym routerze osobno – zostać przy tym).
- `server.js`: `const logsRouter = require("./routes/logs/router");` i
  `app.use("/api/admin/logs", logsRouter);` obok innych tras admina
  (`app.use("/api/admin", authMiddleware)` już je chroni).

### 4. Testy backendu (`node --test`, styl jak `categoryCrud.test.js`)

- `backend/utils/activityLog.test.js` (nowy): podmiana `db` przez
  `require.cache`; sprawdzić, że `insertOne` dostaje poprawny dokument
  (stringi w `userId`/`targetId`, `createdAt` typu Date) i że wyjątek z
  `insertOne` nie wychodzi z funkcji.
- `backend/routes/logs/router.test.js` (nowy): domyślna lista (sort
  `{createdAt: -1}`, skip/limit), filtr `targetType`, 400 dla złego `targetType`
  i `limit=999`.
- Jeden test, że trasa faktycznie loguje – np. w `entryById.test.js`:
  `DELETE` wywołuje `logActivity` z `targetType: "entry"`, `action: "delete"`.
- **Ważne dla istniejących testów:** testy podmieniają cały `db` jednym
  sztucznym `collection()`, więc `insertOne` do `logs` trafiłby np. do tablicy
  kategorii. W każdym teście trasy, która zaczyna logować (`categoryCrud`,
  `userCrud`, `registration`, `passwordReset`, `passwordRequest`, `addEntry`,
  `entryById`, `messages`), podmienić też `../../utils/activityLog` przez
  `require.cache` na funkcję-atrapę (zapisującą wywołania), **przed**
  `require("./router")`. Dodatkowe `findOne` w `DELETE` może wymagać
  dopisania `findOne` do atrap kolekcji.
- Na końcu: `npm test` w `backend/` – wszystko zielone.

## Dokumentacja API (`docs/api/`)

- `components.yaml` → `schemas`: `ActivityLogTargetType` (enum
  `user|entry|category`), `ActivityLog` (pola z modelu, `_id`/`userId`/`targetId`
  jako string, `createdAt` `format: date-time`).
- `paths/logs.yaml` (nowy) z kluczem `admin-logs`: `get`, tag `Logi (admin)`,
  parametry `Page`, `Limit` (+ opis domyślnego 20), `targetType`; odpowiedzi
  200 (`logs` + `Pagination`), 400, 401, 403, 500 – wzór
  `paths/categories.yaml#/admin-categories`.
- `openapi.yaml`: nowy tag `Logi (admin)` i ścieżka
  `/api/admin/logs: $ref: './paths/logs.yaml#/admin-logs'`.
- Opcjonalnie odświeżyć `docs/api/redoc-static.html` poleceniem z README
  (`npx @redocly/cli build-docs ...`) – wymaga sieci.

## Seed

- `seed/data.json`: nowy klucz `logs` z ok. 15–20 przykładowymi rekordami
  pokrywającymi wszystkie trzy `targetType` i różne `action`. `_id` z końcówką
  `…4xx` (`650000000000000000000401` …). `userId`/`targetId` jako zwykłe
  stringi wskazujące na istniejące rekordy (lub usunięte – wtedy `details`
  musi to wyjaśniać). `createdAt` nie wcześniej niż data obiektu. Daty w
  formacie `{"$date": "..."}`.
- `seed/SCHEMA.md`: „czterech kolekcji" → „pięciu", wiersz `logs` w tabeli
  kolekcji (np. min. 10 rekordów), `logs.userId` i `logs.targetId` w tabeli
  „string vs ObjectId", sekcja `### logs` z tabelą pól, zakres `…4xx` w
  „Zasadach spójności".
- `README.md` (sekcja „Import danych startowych"): dopisać `logs` do listy
  kolekcji i poprawić „czterema tablicami" → „pięcioma". Polecenie `mongosh`
  importuje każdy klucz, więc się nie zmienia. Listy endpointów w README nie
  dopisywać (odsyła do `docs/api/`).

## Frontend

### Model `frontend/src/models/activity-log.ts` (nowy)

```ts
export type ActivityLogTargetType = 'user' | 'entry' | 'category';

export interface ActivityLog {
  _id: string;
  userId: string;
  userLogin: string;
  targetType: ActivityLogTargetType;
  action: string;
  targetId: string;
  details: string;
  createdAt: string;
}

export interface ActivityLogQuery {
  page: number;
  limit: number;
  targetType?: ActivityLogTargetType;
}

export interface ActivityLogsResponse {
  logs: ActivityLog[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}
```

### Serwis `frontend/src/app/services/activity-log.ts` (nowy)

Klasa `ActivityLog` (model importowany jako `ActivityLog as ActivityLogData`,
tak jak w `services/category.ts`). Jedna metoda
`getLogs(query, onSuccess, onError)` – `HttpParams`, `GET
${API_URL}/api/admin/logs`, `withCredentials: true`, `subscribe` w serwisie,
prywatne `getErrorMessage` (skopiowane z `category.ts` bez przypadku 409).
Test `activity-log.spec.ts` w stylu `services/category.spec.ts`.

### Komponent `frontend/src/app/components/activity-log/` (nowy: `.ts`, `.html`, `.css`, `.spec.ts`)

- Selector `app-activity-log`, `output` `back` (jak `CategoryManagementComponent`).
- Sygnały: `logs`, `info`, `infoIsError`, `pagination` (`limit: 20`); pole
  `targetType: ActivityLogTargetType | ''`.
- `ngOnInit` → `fetchLogs()`; `resetAndFetch()`, `goToPage(page)` – skopiowane
  z `category-management.ts`.
- Mapa etykiet do wyświetlania, np.
  `{user: 'Konto', entry: 'Wpis', category: 'Kategoria'}` oraz
  `{create: 'Dodanie', update: 'Edycja', delete: 'Usunięcie', register: 'Rejestracja', close: 'Zamknięcie', password_request: 'Prośba o hasło', password_approve: 'Akceptacja hasła', password_reject: 'Odrzucenie hasła'}`
  (nieznana akcja → surowa wartość).
- Widok: nagłówek z przyciskiem „← Panel administratora", `select` filtra
  (Wszystkie / Konta / Wpisy / Kategorie), lista wierszy (data
  `| date: 'dd.MM.yyyy HH:mm'`, login, typ + akcja jako badge, `details`),
  pusty stan, stronicowanie. Bez edycji/usuwania logów.
- Układ: wiersze jak `category-row` w `category-management.html/.css`, nie
  `<table>` (w projekcie nie ma tabel, a wiersze lepiej działają na telefonie).
  Kolory tylko przez istniejące zmienne CSS, żeby działał ciemny motyw.
- `.spec.ts` w stylu `category-management.spec.ts` (mock serwisu, sprawdzenie,
  że lista się ładuje i filtr wywołuje `getLogs` z `targetType`).

### Dashboard

- `pages/dashboard/dashboard.ts`: `type AdminView = 'menu' | 'entries' | 'users' | 'categories' | 'logs';`
  i import `ActivityLogComponent` do `imports`.
- `pages/dashboard/dashboard.html`: czwarta karta w `admin-dashboard__cards`
  (eyebrow „Historia zmian", tytuł „Logi aktywności", ikona SVG w stylu
  pozostałych, `(click)="openAdminView('logs')"`) oraz gałąź
  `} @else if (isAdmin() && adminView() === 'logs') { <app-activity-log (back)="showAdminMenu()" /> }`.
- `pages/dashboard/dashboard.css`: sprawdzić siatkę `.admin-dashboard__cards`
  dla 4 kart (desktop, tablet, telefon); dodać modyfikator koloru
  `admin-dashboard-card--logs`, jeśli karty mają osobne kolory.

## Kolejność pracy

1. Helper + jego test.
2. Endpoint `GET /api/admin/logs` + test + `server.js` + docs API.
3. Wpięcie logów w trasy (konto → wpisy → kategorie) + naprawa atrap w
   istniejących testach + test zapisu logu. `npm test` po każdej grupie.
4. Seed (`data.json`, `SCHEMA.md`, README).
5. Frontend: model, serwis + spec, komponent + spec, dashboard.
   `npm run build` i `npm test -- --watch=false`.
6. Ręcznie z prawdziwą bazą: wykonać po jednej akcji z katalogu i sprawdzić
   je w widoku logów; `curl` na `/api/admin/logs` jako user → 403.
7. Odhaczyć punkty w `todo.md`.
