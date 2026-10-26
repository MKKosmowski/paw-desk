# AGENTS.md

## Kontekst projektu

- To jest projekt edukacyjny. Kod ma być prosty i zrozumiały, na poziomie
  pozostałej części projektu.
- Nie dodawaj nadmiarowej architektury, abstrakcji ani wzorców przeznaczonych
  dla dużych aplikacji produkcyjnych, jeśli nie są konieczne do zadania.
- Zmieniaj tylko zakres wskazany przez użytkownika i trzymaj diff możliwie
  mały.
- Główny frontend znajduje się w `frontend/` i jest aplikacją Angular.
- Backend znajduje się w `backend/` i udostępnia API Express.

## Frontend

- Technologie: Angular 21, TypeScript, Angular Forms, Angular Router,
  Bootstrap i RxJS.
- Kod komponentów znajduje się w `frontend/src/app/`, modele w
  `frontend/src/models/`, a serwisy w `frontend/src/app/services/`.
- Używaj prostego stylu zgodnego z istniejącym kodem: czytelne komponenty,
  proste serwisy i bez niepotrzebnego dzielenia kodu na wiele warstw.
- Typuj dane użytkownika i odpowiedzi API, ale nie komplikuj typów. Używaj
  prymitywów TypeScript (`string`, `number`, `boolean`), a nie obiektowych
  odpowiedników (`String`, `Number`, `Boolean`).
- Unikaj `any`, jeśli można łatwo użyć istniejącego lub prostego interfejsu.
- W serwisach Angulara obsługuj żądania HTTP przez `subscribe()` wewnątrz
  serwisu. Komponenty powinny dostawać proste metody i callbacki sukcesu/błędu,
  zamiast obsługiwać `Observable` z serwisu, chyba że zadanie wyraźnie wymaga
  innego rozwiązania.
- Stan zalogowanego użytkownika powinien być przechowywany i aktualizowany w
  serwisie użytkownika, a komponenty powinny korzystać z tego serwisu.
- Zachowuj istniejący sposób komunikacji z backendem i istniejące nazwy
  endpointów, chyba że użytkownik poprosi o ich zmianę.

## Weryfikacja

Polecenia uruchamiaj z katalogu `frontend/`:

```text
npm run build
npm test -- --watch=false
```

Istniejące testy komponentów mogą wymagać konfiguracji routera (`ActivatedRoute`);
nie naprawiaj niezwiązanych problemów testów, jeśli zadanie ich nie obejmuje.

## Styl pracy

- Najpierw sprawdź istniejącą implementację i wykorzystaj jej wzorce.
- Przed edycją przeczytaj pliki bezpośrednio związane z zadaniem.
- Preferuj małe, konkretne zmiany zamiast pełnej przebudowy.
- Nie zmieniaj backendu ani wyglądu aplikacji, jeśli użytkownik prosi tylko o
  frontendową logikę.
- Nie dodawaj dokumentacji, plików planu ani nowych zależności bez potrzeby.
