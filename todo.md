# Do zrobienia

- [ ] Rate Limiting dla docker desktop (gubi IP)

Ten plik zastępuje `FINAL-CHECKLIST.md`. Kolejność jest celowa: najpierw
porządki i drobne poprawki, potem funkcje dodatkowe, na końcu screeny i ZIP
(bo muszą pokazywać gotowy projekt).

## Porządki i drobne poprawki

- [x] Usunąć `FINAL-CHECKLIST.md` (zastąpiony tym plikiem).
- [x] Zmienić wylogowanie: po `logout` przejście na `/login`, a nie na `/`
  (`frontend/src/app/app.ts`, metoda `logout()`; poprawić też test, jeśli
  sprawdza przekierowanie).
- [x] Zaktualizować lub usunąć `ROADMAP.md`: Etap 3 (seed) jest już zrobiony,
  Etap 1 oznaczony „Nie robić", a Etap 5 odwołuje się do usuwanego
  `FINAL-CHECKLIST.md`.
- [x] README: ogarnięte przez Ciebie. Po dodaniu logów i uploadu dopisać
  tylko ich nowe endpointy.

## Funkcje dodatkowe (kryterium „dodatkowe funkcje")

### Logi aktywności

Szczegółowy plan: `docs/plans/logi-aktywnosci.md`.

- [x] Zapisywać w bazie (kolekcja `logs`), kto, co i kiedy zrobił – dla
  wszystkich użytkowników, nie tylko admina:
  - konta: rejestracja, dodanie/edycja/usunięcie przez admina, prośba o
    zmianę hasła oraz jej akceptacja/odrzucenie (bez logowania i wylogowania),
  - wpisy: dodanie, edycja, usunięcie, zamknięcie wiadomością (bez
    pozostałych operacji na wiadomościach),
  - kategorie: dodanie, zmiana nazwy, usunięcie.
- [x] Endpoint listy logów dostępny tylko dla admina.
- [x] Prosty widok logów w panelu administratora.
- [x] Test backendu dla zapisu logu.
- [x] Zaktualizować `docs/api/`, `seed/data.json`, `seed/SCHEMA.md` i opis
  seeda w README (nowa kolekcja `logs`).

### Upload plików

Szczegółowy plan: `docs/plans/upload-obrazu.md`.

- [x] Ustalić, co jest wgrywane (np. załącznik do zgłoszenia lub do
  wiadomości) i jakie typy plików oraz jaki limit rozmiaru. Zatwierdzone:
  jeden obraz PNG/JPEG do 2 MB na zgłoszenie, zapis na dysku w
  `backend/uploads/`.
- [x] Endpoint uploadu i pobierania z kontrolą dostępu.
- [x] Walidacja typu i rozmiaru po stronie backendu i frontendu.
- [x] Test backendu.
- [x] Uwaga: upload zwykle wymaga nowej zależności (np. `multer`), więc
  potrzebna zgoda przed dodaniem. Plan używa wbudowanego `express.raw()`,
  więc nowa zależność nie jest potrzebna.

### Toasty

- [x] Zastąpić alerty (`entryInfo` w dashboardzie i podobne komunikaty)
  toastami sukcesu i błędu.
- [x] Zrobić to jednym prostym serwisem, bez nowych bibliotek.

## Przed oddaniem

- [ ] Sprawdzić ręcznie z prawdziwą bazą: logowanie, sesja, wylogowanie,
  role, CRUD wpisów, CRUD użytkowników, kategorie, logi, upload.
- [ ] Sprawdzić próbę dostępu do cudzych rekordów i tras admina bez UI
  (np. `curl`).
- [ ] Sprawdzić responsywność (telefon, tablet) w jasnym i ciemnym motywie.
- [ ] `npm test` w `backend/` oraz `npm run build` i
  `npm test -- --watch=false` w `frontend/`.
- [ ] Screeny: `screenshot.png` w katalogu głównym, pokazujący dashboard z
  widocznym zalogowanym użytkownikiem i działaniami CRUD.
- [ ] ZIP: katalog `imie.nazwisko.nazwa-projektu/` z `backend/`, `frontend/`,
  `seed/`, `screenshot.png` i `README.md`; bez `node_modules`, `dist`, `.env`,
  `.idea` i `backend/uploads/`. Spakować do `imie.nazwisko.nazwa-projektu.zip`, otworzyć i
  sprawdzić zawartość.

## Poza zakresem oddania (Twoje notatki)

- [ ] nginx i całe security. Szczegółowy plan: `docs/plans/konteneryzacja.md`.
  - [x] M1: Mongo w kontenerze (z hasłem), dev na hoście.
  - [x] M2: jeden origin – `/api/check`, względne adresy we frontendzie,
    proxy `ng serve`, usunięcie CORS.
  - [x] M3: sesje w Mongo (`connect-mongo`).
  - [x] M4: Dockerfile backendu i frontendu, nginx, pełny compose, LAN.
  - [ ] Później: HTTPS (self-signed).
- [ ] Przygotować się do rozmowy ustnej: sesje, cookies, middleware, połączenie
  z bazą, podział ról (zaliczenie jest ustne i może zawierać zadanie
  praktyczne).

## Do decyzji (nie zakładałem)

- [ ] Pole `priority` we wpisach: dodać (seed, formularz, filtr) czy uznać za
  zbędne? `projekt.md` wspomina o „różnych priorytetach" w seedzie, ale jako
  przykład pola.
