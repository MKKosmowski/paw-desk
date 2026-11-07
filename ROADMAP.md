RESPONSYWNOŚĆ

# Roadmap większych zmian

Dokument opisuje prace pozostające po wykonaniu prostych poprawek. Kolejność jest celowa: najpierw bezpieczeństwo i model danych, potem panel administratora i dane do oddania.

## Etap 1 — rozdzielenie dostępu do danych — Nie robić

- [ ] Ograniczyć odczyt wpisów do rekordów bieżącego użytkownika.
- [ ] Usunąć widok wszystkich wpisów dla zwykłego użytkownika. 
- [ ] Zostawić CRUD wpisów wyłącznie dla właściciela rekordu.
- [ ] Przenieść operacje administratora z wpisów na kolekcję `users`.
- [ ] Dodać testy prób odczytu i modyfikacji cudzych danych.

## Etap 1.5 — CRUD kategorii dla administratora - Zrobione

- [x] Dodać endpoint listowania kategorii.
- [x] Dodać endpoint tworzenia kategorii przez administratora.
- [x] Dodać endpointy edycji i usuwania kategorii.
- [x] Zabezpieczyć endpointy kategorii middleware logowania i roli `admin`.
- [x] Dodać prosty widok zarządzania kategoriami w dashboardzie administratora.

## Etap 2 — CRUD użytkowników dla administratora - Zrobione

- [x] Dodać endpoint listowania użytkowników bez haseł.
- [x] Dodać endpoint tworzenia użytkownika przez administratora.
- [x] Dodać endpointy edycji i usuwania użytkownika.
- [x] Zabezpieczyć te endpointy middleware logowania i roli `admin`.
- [x] Dodać prosty widok tabeli użytkowników w dashboardzie administratora.

> Panel użytkowników jest obecnie prostą listą wierszy z akcjami CRUD, a nie literalnym elementem HTML `<table>`.

## Etap 3 — dane i spójność modelu

- [ ] Przygotować `seed/data.json` z kolekcjami `users` i `tasks`.
- [ ] Wygenerować minimum 100 rekordów zadań.
- [ ] Dodać różne statusy, priorytety i kilku właścicieli.
- [ ] Ustalić, czy nazwa kolekcji MongoDB zostaje `entry`, czy zmienia się na `tasks`.
- [ ] Dodać instrukcję importu seedera do MongoDB.

## Etap 4 — dopracowanie interfejsu

- [ ] Zastąpić widok wpisów tabelą CRUD, jeśli wymaganie tabeli będzie oceniane dosłownie.
- [x] Dodać sortowanie, filtrowanie lub paginację.
- [x] Pokazać administratorowi listę kont zamiast listy wpisów.
- [ ] Sprawdzić responsywność i komunikaty błędów po zmianach.

## Etap 5 — końcowa weryfikacja

- [x] Uruchomić testy backendu i frontendu.
- [ ] Sprawdzić ręcznie logowanie, sesję, wylogowanie i role.
- [ ] Sprawdzić próbę dostępu do cudzych rekordów bez użycia interfejsu.
- [x] Uzupełnić `FINAL-CHECKLIST.md` i przygotować paczkę do oddania.
