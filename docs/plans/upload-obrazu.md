# Plan: obraz dołączony do zgłoszenia (upload plików)

Plan dla punktu „Upload plików" z `todo.md`. Napisany tak, żeby mógł go podjąć
inny agent bez czytania wcześniejszej rozmowy. Przed implementacją przeczytaj
`CLAUDE.md` i `AGENTS.md` (prosty kod, styl jak w projekcie, docs API
aktualizowane razem z backendem).

Status: **zaplanowane i zatwierdzone przez użytkownika (2026-11-13), nic nie
zaimplementowano.** Decyzje z sekcji „Decyzje" są ostateczne; jeśli użytkownik
później coś zmieni, jego wersja wygrywa nad tym planem.

## User story

Jako **zalogowany użytkownik** chcę dołączyć do swojego zgłoszenia jeden obraz
(np. zrzut ekranu błędu), aby osoba pomagająca od razu widziała, o co chodzi.

Kryteria akceptacji:

1. W formularzu dodawania i edycji zgłoszenia można wybrać jeden plik PNG lub
   JPEG do 2 MB. Zły typ lub za duży plik → komunikat w formularzu, nic nie
   jest wysyłane.
2. Obraz trafia na serwer (katalog `backend/uploads/`), a we wpisie w bazie
   zapisuje się tylko informacja o nim (pole `image`).
3. Każdy zalogowany użytkownik, który widzi zgłoszenie, widzi też jego obraz
   na karcie zgłoszenia. Niezalogowany dostaje 401 (obraz nie jest publiczny).
4. Dodać, podmienić lub usunąć obraz może tylko autor zgłoszenia albo admin
   (tak samo jak przy edycji wpisu). Inny użytkownik dostaje 404.
5. Backend sam sprawdza typ (po pierwszych bajtach pliku, nie po nazwie ani
   nagłówku) i rozmiar. Ominięcie frontendu (np. `curl`) nic nie daje.
6. Podmiana obrazu usuwa stary plik z dysku; usunięcie obrazu lub całego
   zgłoszenia usuwa plik z dysku.

## Decyzje

| Pytanie | Decyzja | Dlaczego |
|---|---|---|
| Co wgrywamy | 1 obraz na zgłoszenie (`entry`), nie do wiadomości | Prośba użytkownika. |
| Typy | `image/png`, `image/jpeg` | Najczęstsze zrzuty ekranu; łatwo je rozpoznać po pierwszych bajtach. Bez SVG (SVG to XML i może zawierać skrypt) i bez GIF/WebP (niepotrzebne). |
| Limit | 2 MB | Wystarczy na zrzut ekranu; mały na tyle, że nie zapcha dysku. |
| Gdzie plik | dysk: `backend/uploads/` | „Zapis po backendzie"; klasyczne rozwiązanie, łatwe do pokazania na zaliczeniu. Baza trzyma tylko metadane. |
| Nazwa pliku na dysku | losowa: `crypto.randomUUID()` + `.png`/`.jpg` | Nigdy nie używamy nazwy od użytkownika → brak path traversal (`../../server.js`) i kolizji nazw. |
| Jak wysyłamy plik | **surowe bajty** w body (`PUT` z `Content-Type: image/png`), parser `express.raw()` wbudowany w Express | **Bez nowej zależności** (`multer` niepotrzebny). Przy jednym pliku bez dodatkowych pól `multipart/form-data` nic nie daje. |
| Kiedy wysyłamy | osobne żądanie **po** zapisaniu wpisu | Nie zmienia istniejącego `POST /api/entry` (JSON, walidacja). `POST /api/entry` zaczyna tylko zwracać `id` nowego wpisu. |
| Jak serwujemy | `GET /api/entry/:id/image` za `requireLogin`, `res.sendFile` | **Nie** `express.static("uploads")` – static nie sprawdza sesji. |
| Kto widzi | każdy zalogowany | Tak jak lista zgłoszeń (`GET /api/entries` pokazuje wszystkie wpisy zalogowanym). |
| Logi aktywności | zmiana obrazu = log `entry` / `update` | Bez nowej akcji, więc widok logów we froncie nie wymaga zmian. |

### Zatwierdzone przez użytkownika

- Typy PNG + JPEG i limit 2 MB.
- Plik na dysku w `backend/uploads/` (odrzucona alternatywa: `Binary` w
  MongoDB).

## Model danych

Kolekcja `entry` dostaje **opcjonalne** pole (brak pola = brak obrazu):

```js
image: {
  fileName: "3f2c...-uuid.png", // nazwa na dysku w backend/uploads/
  mimeType: "image/png",       // "image/png" albo "image/jpeg"
  size: 123456,                // bajty
  uploadedAt: Date,
}
```

Seed (`seed/data.json`) **bez zmian** – wpisy z seeda nie mają obrazów (plików
i tak nie ma w ZIP-ie). W `seed/SCHEMA.md` dopisać pole jako opcjonalne.

## Backend

### Nowe pliki

1. `backend/routes/entries/imageValidation.js` (styl jak
   `entryValidation.js`): czysta funkcja bez Expressa.

   ```js
   const MAX_IMAGE_SIZE = 2 * 1024 * 1024;
   const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

   // Zwraca {mimeType, extension} albo {message} (jak validateEntryData).
   function validateImage(body) {
       if (!Buffer.isBuffer(body) || body.length === 0) {
           return {message: "Wybierz plik PNG lub JPEG"};
       }
       if (body.length > MAX_IMAGE_SIZE) {
           return {message: "Obraz może mieć maksymalnie 2 MB"};
       }
       if (body.subarray(0, 8).equals(PNG_SIGNATURE)) {
           return {mimeType: "image/png", extension: ".png"};
       }
       // JPEG zaczyna się od FF D8 FF
       if (body.length >= 3 && body[0] === 0xff && body[1] === 0xd8 && body[2] === 0xff) {
           return {mimeType: "image/jpeg", extension: ".jpg"};
       }
       return {message: "Dozwolone są tylko obrazy PNG i JPEG"};
   }

   module.exports = {validateImage, MAX_IMAGE_SIZE};
   ```

2. `backend/routes/entries/entryImage.js` – trasy obrazu. Początek pliku:

   ```js
   const express = require("express");
   const fs = require("node:fs");
   const path = require("node:path");
   const crypto = require("node:crypto");
   const {ObjectId} = require("mongodb");
   const {db} = require("../../db");
   const {validateImage, MAX_IMAGE_SIZE} = require("./imageValidation");
   const logActivity = require("../../utils/activityLog");

   const router = express.Router();
   const UPLOAD_DIR = path.join(__dirname, "../../uploads");
   fs.mkdirSync(UPLOAD_DIR, {recursive: true});

   const isAdmin = (req) => req.session.user?.role === "admin";
   // Parsuje body do Buffera tylko dla tych typów; dla innych req.body zostaje puste.
   const readImage = express.raw({type: ["image/png", "image/jpeg"], limit: MAX_IMAGE_SIZE});
   ```

   - `PUT /entry/:id/image` (`readImage` jako middleware trasy):
     1. `ObjectId.isValid` → inaczej 400 „Nieprawidłowy identyfikator wpisu".
     2. `validateImage(req.body)` → `{message}` = 400.
     3. Filtr jak w `entryById.js`: `{_id}` + `userId: req.session.userId`,
        jeśli nie admin. `findOne` → brak = 404 „Nie znaleziono wpisu".
     4. `fileName = crypto.randomUUID() + extension`;
        `await fs.promises.writeFile(path.join(UPLOAD_DIR, fileName), req.body)`.
     5. `updateOne(filter, {$set: {image: {fileName, mimeType, size: req.body.length, uploadedAt: new Date()}, updatedAt: new Date()}})`.
     6. Jeśli `entry.image` istniał → usuń stary plik (helper niżej).
     7. `logActivity({user: req.session.user, targetType: "entry", action: "update", targetId: req.params.id, details: "Dodano obraz: " + entry.title})`.
     8. 200 `{message: "Obraz zapisano poprawnie"}`. Błąd → `console.error` + 500.
   - `GET /entry/:id/image` (każdy zalogowany):
     1. Walidacja id → 400. `findOne({_id})`; brak wpisu lub brak
        `entry.image` → 404 „Nie znaleziono obrazu".
     2. `res.type(entry.image.mimeType)` i
        `res.sendFile(entry.image.fileName, {root: UPLOAD_DIR}, (err) => { if (err && !res.headersSent) res.status(404).json({message: "Nie znaleziono obrazu"}); })`.
        `root` dodatkowo blokuje `..`.
   - `DELETE /entry/:id/image` (autor lub admin): filtr jak w PUT, brak
     wpisu/obrazu → 404, `$unset: {image: ""}`, usuń plik, log `update`
     („Usunięto obraz: <tytuł>"), 200 `{message: "Obraz usunięto"}`.
   - Helper w tym samym pliku, eksportowany do użycia w `entryById.js`:

     ```js
     async function removeImageFile(fileName) {
         try {
             await fs.promises.unlink(path.join(UPLOAD_DIR, fileName));
         } catch (err) {
             if (err.code !== "ENOENT") {
                 console.error(err);
             }
         }
     }
     ```

   - Na końcu routera obsługa „za dużego pliku" (bez tego Express odda HTML):

     ```js
     router.use((err, req, res, next) => {
         if (err.type === "entity.too.large") {
             return res.status(413).json({message: "Obraz może mieć maksymalnie 2 MB"});
         }
         return next(err);
     });
     ```

   - Eksport: `module.exports = router; module.exports.removeImageFile = removeImageFile;`

### Zmiany w istniejących plikach

- `backend/routes/entries/router.js`: `entriesRouter.use('', entryImage);`
  (po `entryById`). `requireLogin` już działa dla całego routera.
- `backend/routes/entries/addEntry.js`: odpowiedź 201 dostaje `id`:
  `{message: "Wpis dodano poprawnie", id: result.insertedId}` (przenieść
  `res.status(201)` do środka `try`, bo tam jest `result`).
- `backend/routes/entries/entryById.js`, `DELETE /entry/:id`: po udanym
  `deleteOne`, jeśli `entry.image` → `await removeImageFile(entry.image.fileName)`.
- `backend/server.js`: limiter jak pozostałe, np.
  `const imageLimiter = rateLimit({windowMs: 10 * 60 * 1000, limit: 10, ...})`
  i `app.put("/api/entry/:id/image", imageLimiter);`. Globalne
  `express.json({limit: "100kb"})` nie przeszkadza – nie parsuje `image/png`.
- `backend/.gitignore`: dopisać `uploads/`.

### Bezpieczeństwo – lista kontrolna

- Typ sprawdzany po bajtach pliku (`validateImage`), nie po `Content-Type`
  ani rozszerzeniu.
- Limit rozmiaru egzekwuje `express.raw({limit})` (przerywa czytanie, zanim
  cały plik trafi do pamięci) + `validateImage`.
- Nazwa pliku generowana przez serwer, ścieżka zawsze przez
  `path.join(UPLOAD_DIR, …)` / `sendFile(…, {root})`.
- Odpowiedź z typem z bazy; `helmet` już ustawia
  `X-Content-Type-Options: nosniff`, więc przeglądarka nie „zgaduje" typu.
- Uprawnienia jak przy edycji wpisu (autor lub admin), odczyt tylko po
  zalogowaniu.
- Brak SVG (mógłby zawierać `<script>`).
- Limiter zapytań na PUT.

### Testy (`node --test`, styl jak `addEntry.test.js`)

1. `imageValidation.test.js`: PNG (8 bajtów nagłówka + coś) → `image/png`;
   JPEG → `image/jpeg`; tekst `"hello"` → `message`; pusty bufor / `undefined`
   → `message`; bufor `MAX_IMAGE_SIZE + 1` → `message`.
2. `entryImage.test.js` (podmiana `db` i `activityLog` przez `require.cache`,
   handler wyciągnięty z `router.stack` jak w `addEntry.test.js` – uwaga: PUT
   ma dwa middleware, `readImage` i handler, więc handler to ostatni element
   `route.stack`):
   - PUT z buforem tekstowym → 400 i brak `updateOne`.
   - PUT na cudzy wpis (mock `findOne` zwraca `null`) → 404.
   - GET wpisu bez `image` → 404.
   Zapis na dysk nie musi być testowany jednostkowo (sprawdzić ręcznie).
3. `addEntry.test.js`: dopisać asercję, że odpowiedź 201 zawiera `id`.

## Dokumentacja API (`docs/api/`)

- `paths/entries.yaml`: nowa sekcja `entry-image` z `get`, `put`, `delete`.
  PUT: `requestBody` z `content: image/png` i `image/jpeg`,
  `schema: {type: string, format: binary}`; odpowiedzi 200, 400, 401, 404,
  413, 429. GET: 200 z `image/png`/`image/jpeg` (binary), 401, 404.
  `POST /api/entry`: odpowiedź 201 z polem `id`.
- `openapi.yaml`: `/api/entry/{id}/image: $ref: './paths/entries.yaml#/entry-image'`.
- `components.yaml`: w schemacie wpisu opcjonalne `image`
  (`fileName`, `mimeType`, `size`, `uploadedAt`).

## Frontend

1. `frontend/src/models/entry.ts`:
   - `Entry`: `image?: { fileName: string; mimeType: string; size: number; uploadedAt: string };`
   - `AddEntryResponse`: dodać `id: string`.
   - `EntryFormData`: `imageFile: File | null; removeImage: boolean;`
   - `FormErrorField`: dodać `'image'`.
2. `frontend/src/app/services/entry.ts` (styl jak reszta – `subscribe` w
   serwisie, callbacki):
   - `addEntry`: `onSuccess` dostaje też `id` (`(message, id) => …`).
   - `uploadEntryImage(id, file, onSuccess, onError)`:
     `this.httpClient.put<EntryMutationResponse>(`${API_URL}/api/entry/${id}/image`, file, {withCredentials: true, headers: {'Content-Type': file.type}})`.
     `HttpClient` wysyła `File` jako surowe bajty.
   - `deleteEntryImage(id, onSuccess, onError)` – `DELETE` na ten sam adres.
   - `entryImageUrl(entry: EntryData): string` →
     `${API_URL}/api/entry/${entry._id}/image?v=${entry.image?.fileName}`
     (`?v=` zmienia się przy podmianie, więc przeglądarka nie pokaże starego
     obrazu z cache).
   - `getErrorMessage`: `case 413: return 'Obraz może mieć maksymalnie 2 MB';`
3. `entry-form-modal` (`.ts` + `.html`):
   - `<input type="file" class="form-control" accept="image/png,image/jpeg" (change)="onFileSelected($event)">`
     pod kategorią. Pliku **nie** wiążemy przez `ngModel`.
   - `onFileSelected(event: Event)`: bierze `(event.target as HTMLInputElement).files?.[0]`,
     sprawdza `file.type` (`image/png`/`image/jpeg`) i `file.size <= 2 * 1024 * 1024`;
     błąd → lokalny sygnał `imageError` i `imageFile = null`.
   - W trybie edycji, gdy `entry()?.image`: miniatura obecnego obrazu i
     checkbox „Usuń obraz" (`removeImage`).
   - `submit()` dodaje `imageFile` i `removeImage` do emitowanych danych.
4. `pages/dashboard/dashboard.ts`:
   - `addEntry`: w `onSuccess(message, id)` – jeśli `data.imageFile`, wywołaj
     `uploadEntryImage(id, …)` i dopiero w jego callbacku zamknij modal i
     `fetchEntries()`. Gdy upload się nie uda: wpis już istnieje, więc pokaż
     błąd („Zgłoszenie dodano, ale nie udało się wgrać obrazu: …"), zamknij
     modal i odśwież listę.
   - `updateEntry`: po sukcesie – jeśli `imageFile` → upload, w przeciwnym
     razie jeśli `removeImage` → `deleteEntryImage`, potem zamknij i odśwież.
     Wydzielić mały prywatny helper `saveEntryImage(id, data, done)`, żeby nie
     powielać kodu w obu metodach.
5. `components/entry-card` (`.ts` + `.html`): pod opisem, gdy
   `entry().image`, link otwierający obraz w nowej karcie
   (`target="_blank" rel="noopener"`) z `<img [src]="imageUrl()" alt="Obraz dołączony do zgłoszenia" loading="lazy">`
   + prosty CSS (`max-width: 100%; max-height: 240px; object-fit: contain`).
   `<img>` sam wysyła cookie sesji (frontend `:4200` i backend `:3000` to ta
   sama „site", cookie ma `sameSite: lax`), więc nie trzeba pobierać obrazu
   przez `HttpClient`.
6. Testy frontu: w `entry.spec.ts` test, że `uploadEntryImage` robi `PUT` na
   `/api/entry/<id>/image` z plikiem w body. Nie naprawiać niezwiązanych testów.

## README / todo / seed

- README: jedno zdanie, że wgrane obrazy trafiają do `backend/uploads/`
  (katalog tworzy się sam, jest w `.gitignore`), plus odesłanie do docs API.
- `seed/SCHEMA.md`: opcjonalne pole `entry.image`.
- `todo.md`: odhaczyć punkty „Upload plików"; przy ZIP-ie **nie** pakować
  `backend/uploads/`.

## Kolejność pracy

1. Backend: `imageValidation.js` + test → `entryImage.js` + test → zmiany w
   `addEntry.js`, `entryById.js`, `router.js`, `server.js`, `.gitignore`.
   `npm test` w `backend/`.
2. Docs API + `seed/SCHEMA.md`.
3. Frontend: model → serwis (+ test) → formularz → dashboard → karta.
   `npm run build` i `npm test -- --watch=false` w `frontend/`.
4. Ręcznie: dodać zgłoszenie z PNG, podmienić na JPEG (stary plik znika z
   `uploads/`), usunąć obraz, usunąć zgłoszenie z obrazem; wysłać `curl`-em
   plik `.txt` przemianowany na `.png` (400), plik > 2 MB (413), PUT na cudze
   zgłoszenie (404), GET bez cookie (401).
