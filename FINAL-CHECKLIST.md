# Checklista końcowa przed oddaniem

## Kod i funkcje

- [x] Frontend znajduje się w `frontend/`.
- [x] Backend znajduje się w `backend/`.
- [x] Logowanie i rejestracja działają.
- [x] Sesja i wylogowanie działają.
- [x] Dashboard jest dostępny po zalogowaniu.
- [x] Istnieje CRUD wpisów (`entries` jako odpowiednik `tasks`).
- [ ] Użytkownik widzi wyłącznie własne rekordy.
- [ ] Administrator ma CRUD użytkowników.
- [ ] Role są rozdzielone zgodnie z wymaganiami.
- [ ] Backendowe ograniczenia dostępu są pokryte testami.

## Dane i dokumentacja

- [ ] Istnieje `seed/data.json`.
- [ ] Seed zawiera kolekcję `users`.
- [ ] Seed zawiera minimum 100 rekordów zadań.
- [ ] Rekordy mają różne statusy, priorytety i właścicieli.
- [x] Istnieje główny `README.md`.
- [ ] README opisuje import seedera do MongoDB.
- [x] README zawiera aktualną listę endpointów.

## Pliki do paczki

- [ ] Wykonać `screenshot.png` z działającym dashboardem.
- [ ] Sprawdzić, czy screenshot pokazuje zalogowanego użytkownika i CRUD.
- [ ] Usunąć `node_modules`, `dist` i pliki środowiskowe z paczki.
- [ ] Utworzyć katalog `imie.nazwisko.nazwa-projektu/`.
- [ ] Spakować katalog do `imie.nazwisko.nazwa-projektu.zip`.
- [ ] Otworzyć ZIP i sprawdzić jego zawartość.

## Weryfikacja

- [x] `cd backend; npm test`
- [x] `cd frontend; npm run build`
- [x] `cd frontend; npm test -- --watch=false`
- [ ] Ręcznie sprawdzić działanie z MongoDB.
