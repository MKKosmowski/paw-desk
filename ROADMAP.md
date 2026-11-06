# Roadmap większych zmian

Dokument opisuje prace pozostające po wykonaniu prostych poprawek. Kolejność jest celowa: najpierw bezpieczeństwo i model danych, potem panel administratora i dane do oddania.

## Etap 1 — rozdzielenie dostępu do danych — Nie robić

- [ ] Ograniczyć odczyt wpisów do rekordów bieżącego użytkownika.
- [ ] Usunąć widok wszystkich wpisów dla zwykłego użytkownika. 
- [ ] Zostawić CRUD wpisów wyłącznie dla właściciela rekordu.
- [ ] Przenieść operacje administratora z wpisów na kolekcję `users`.
- [ ] Dodać testy prób odczytu i modyfikacji cudzych danych.

## Etap 1.5 — CRUD kategorii dla administratora - Zrobione

## Etap 2 — CRUD użytkowników dla administratora

- [ ] Dodać endpoint listowania użytkowników bez haseł.
- [ ] Dodać endpoint tworzenia użytkownika przez administratora.
- [ ] Dodać endpointy edycji i usuwania użytkownika.
- [ ] Zabezpieczyć te endpointy middleware logowania i roli `admin`.
- [ ] Dodać prosty widok tabeli użytkowników w dashboardzie administratora.

## Etap 3 — dane i spójność modelu

- [ ] Przygotować `seed/data.json` z kolekcjami `users` i `tasks`.
- [ ] Wygenerować minimum 100 rekordów zadań.
- [ ] Dodać różne statusy, priorytety i kilku właścicieli.
- [ ] Ustalić, czy nazwa kolekcji MongoDB zostaje `entry`, czy zmienia się na `tasks`.
- [ ] Dodać instrukcję importu seedera do MongoDB.

## Etap 4 — dopracowanie interfejsu

- [ ] Zastąpić widok wpisów tabelą CRUD, jeśli wymaganie tabeli będzie oceniane dosłownie.
- [ ] Dodać sortowanie, filtrowanie lub paginację.
- [ ] Pokazać administratorowi listę kont zamiast listy wpisów.
- [ ] Sprawdzić responsywność i komunikaty błędów po zmianach.

## Etap 5 — końcowa weryfikacja

- [x] Uruchomić testy backendu i frontendu.
- [ ] Sprawdzić ręcznie logowanie, sesję, wylogowanie i role.
- [ ] Sprawdzić próbę dostępu do cudzych rekordów bez użycia interfejsu.
- [x] Uzupełnić `FINAL-CHECKLIST.md` i przygotować paczkę do oddania.
