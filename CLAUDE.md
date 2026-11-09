# CLAUDE.md

@AGENTS.md

## Zasady nadrzędne (ważniejsze od domyślnych nawyków)

- **To jest projekt edukacyjny.** Pisząc kod, używaj jak najprostszych, ale
  poprawnych rozwiązań.
- **Trzymaj się poziomu, który już jest w projekcie.** Przed pisaniem sprawdź,
  jak podobną rzecz zrobiono w istniejącym kodzie, i zrób to samo w tym stylu.
  Nie wprowadzaj bardziej zaawansowanych wzorców, bibliotek ani abstrakcji, niż
  projekt już używa.
- **Zawsze minimalna i najprostsza implementacja.** Tylko to, o co prosi
  użytkownik, bez dodatków „na zapas".
- **Pewność poniżej 90% = nie implementuj, zapytaj.** Jeśli nie jesteś czegoś
  pewien na co najmniej 90% (wymagania, zachowanie istniejącego kodu, wybór
  rozwiązania), nie zgaduj i nie implementuj. Zadaj użytkownikowi pytanie.
- **Przy większej funkcjonalności dopisz user story.** Przed implementacją
  większego działania napisz krótkie user story („Jako <rola> chcę <cel>, aby
  <korzyść>", ewentualnie z kryteriami akceptacji), żeby użytkownik mógł
  sprawdzić, że dobrze rozumiesz zadanie. Zaczekaj na jego potwierdzenie, jeśli
  user story budzi jakiekolwiek wątpliwości.

## Struktura

- `frontend/` – Angular 21 (TypeScript, Bootstrap), testy: Vitest.
- `backend/` – Express 5 + MongoDB, sesje w cookie, testy: `node --test`.
- Dokumenty projektu: `projekt.md`, `ROADMAP.md`, `FINAL-CHECKLIST.md`,
  `README.md` (endpointy i format danych), `todo.md`.

## Komendy

Backend (z katalogu `backend/`; wymaga `.env` na podstawie `.env.example`):

```bash
npm install
npm run dev     # nodemon, http://localhost:3000
npm test        # node --test
```

Frontend (z katalogu `frontend/`):

```bash
npm install
npm start                   # ng serve, http://localhost:4200
npm run build
npm test -- --watch=false
```

## Uwagi

- Testy backendu leżą obok kodu (`*.test.js`); nowe zachowanie backendu pokrywaj
  prostym testem w tym samym stylu.
- Nie dodawaj nowych zależności bez zgody użytkownika.
