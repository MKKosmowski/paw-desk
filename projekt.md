# Zadanie 059 — Projekt: FullStack Aplication (Frontend + Backend + mongoDB)

## 🎯 Cel

Stwórz kompletny projekt webowy (frontend + backend) zawierający system rejestracji i logowania oraz dashboard z tabelą CRUD. Projekt ma być pełnoprawną aplikacją, w której użytkownicy mają przypisane role (user oraz admin) — admin ma rozszerzone uprawnienia, np. usuwanie rekordów.

## Wymagania ogólne

* Projekt składa się z dwóch oddzielnych katalogów: `frontend` i `backend`.
* Frontend uruchamia się na porcie **4200**.
* Backend uruchamia się na porcie **3000**.
* Połączenie z MongoDB realizowane jest przez oddzielny plik `db.js` w katalogu backend.
* Trasy (routes) backendu są umieszczone w oddzielnym pliku `routes.js` (katalogu `routes/`).
* Sesje/ciasteczka muszą działać poprawnie — aplikacja ma wykorzystywać cookies lub sesję serwerową do utrzymania zalogowanego użytkownika.
* Uprawnienia: rozróżnienie ról `user` i `admin`. Każda rola ma dostęp wyłącznie do przypisanej jej kolekcji MongoDB: `user` do `tasks`, a `admin` do `users`.

## Funkcjonalności minimalne (muszą działać)

1. Strona bez autoryzacji: np prezentacja, informacje o projekcie.
2. Strona rejestracji: rejestracja nowego użytkownika.
3. Strona logowania: logowanie użytkownika i ustawienie sesji/cookie.
4. Dashboard (strona zabezpieczona): tabela z danymi i pełnym CRUD (Create, Read, Update, Delete).Pojawia się ta opcja w menu po zalogowaniu.
5. Użytkownik z rolą `user` ma dostęp do kolekcji `tasks` i widzi wyłącznie własne rekordy. Użytkownik z rolą `admin` ma dostęp do kolekcji `users` i może zarządzać kontami użytkowników. Każda rola może wykonywać operacje wyłącznie w przypisanej jej kolekcji.
6. Walidacja formularzy po stronie frontend i backend.
7. Możliwość wylogowania z przejściem do strony logowania. Opcja dashboard z menu znika.

## Wymagania dotyczące bazy danych i schematu

* Baza MongoDB musi zawierać dwie kolekcje: `tasks` dla roli `user` oraz `users` dla roli `admin`.
* Dokumenty w kolekcji `tasks` muszą zawierać **minimum 5 pól** (np. `userId`, `title`, `description`, `status`, `createdAt`, `priority`).
* Wymagane jest dostarczenie pliku `seed/data.json` z danymi obu kolekcji, w tym **co najmniej 100 rekordów w kolekcji `tasks`**. Rekordy powinny ilustrować różne stany i priorytety oraz być przypisane do różnych użytkowników.
* Połączenie do MongoDB przez `db.js` (w backend) i użycie go w trasach.

## Struktura projektu (oczekiwana)

* `frontend/` — aplikacja SPA (Angular, React lub inne) uruchamiana na porcie 4200.
* `backend/` — serwer (Node/Express lub inny) uruchamiany na porcie 3000.
* `backend/db.js` — plik odpowiedzialny za połączenie z MongoDB.
* `backend/routes.js` (lub `backend/routes/`) — trasy API, z odpowiednimi middleware autoryzacyjnymi.
* Kolekcja `tasks` — rekordy zadań, dostępne dla roli `user`.
* Kolekcja `users` — konta i role użytkowników, dostępne dla roli `admin`.
* `seed/data.json` — dane obu kolekcji, w tym ≥100 rekordów `tasks`.

## UI / Styl

* Użyj Bootstrap (w wersji kompatybilnej z twoim frontendem) w celu estetycznego wyglądu.
* UI/Dobre UX będą elementem oceny: czytelność, responsywność, przyjazne formularze, przejrzysta tabela z możliwością sortowania/paginacji (opcjonalnie).

## Bezpieczeństwo i middleware

* Użyj middleware sprawdzających zalogowanie oraz rolę użytkownika na zabezpieczonych trasach API.
* Rola `user` może wykonywać CRUD tylko w kolekcji `tasks` i wyłącznie dla własnych rekordów; nie może odczytywać ani modyfikować kolekcji `users`.
* Rola `admin` może wykonywać CRUD tylko w kolekcji `users`; nie może odczytywać ani modyfikować kolekcji `tasks`.
* Egzekwuj te ograniczenia po stronie backendu — samo ukrycie opcji w interfejsie nie stanowi zabezpieczenia.
* Sesja — musi działać poprawnie.

## Pliki do dostarczenia (finalna paczka)

Przygotuj jedno archiwum ZIP o nazwie w formacie `imie.nazwisko.nazwa-projektu.zip`. W nazwie podaj swoje imię, nazwisko i nazwę projektu.

Archiwum powinno zawierać kompletny projekt w następującej strukturze:

```text
imie.nazwisko.nazwa-projektu/
├── backend/
├── frontend/
├── seed/
│   └── data.json
├── screenshot.png
└── README.md
```

Plik `README.md` umieść w głównym katalogu projektu. Powinien zawierać instrukcję uruchomienia frontendu i backendu, opis endpointów, format danych oraz instrukcję załadowania `seed/data.json` do MongoDB. Zrzut ekranu powinien przedstawiać działający dashboard z widocznym zalogowanym użytkownikiem i działaniami CRUD.

## Kryteria oceny

* **Działanie** (45%): poprawne logowanie/rejestracja, działające sesje/cookies, działające CRUD na dashboardzie, uprawnienia user/admin.
* **Baza danych** (20%): poprawne połączenie z MongoDB przez `db.js`, dokumenty zawierają co najmniej 5 pól, dostarczono `seed/data.json` z ≥100 rekordami.
* **Bezpieczeństwo** (10%): poprawne użycie middleware zabezpieczających trasy, brak możliwości wykonania operacji bez autoryzacji.
* **UI / UX** (10%): estetyka (Bootstrap), responsywność, wygodna obsługa CRUD w tabeli.
* **Struktura projektu i dokumentacja** (5%): czytelny podział na frontend/backend, instrukcja uruchomienia, opis endpointów.
* **Dodatkowe funkcje** (10%): paginacja, sortowanie tabeli, filtrowanie, logi aktywności, upload plików, itp.

## Jak przygotować i uruchomić (skrót, do opisania w README)

* W katalogu `backend`: `npm install`, utworzyć plik `.env` z danymi połączenia do MongoDB, uruchomić serwer (`npm run dev` lub `node server.js`).
* W katalogu `frontend`: zainstalować zależności (`npm install`), uruchomić aplikację (`ng serve` lub `npm start`) na porcie 4200.
* Import danych: instrukcja w `README.md` jak załadować `seed/data.json` do MongoDB (np. `mongoimport` lub skrypt seedujący).

## Wskazówki dodatkowe (nieobowiązkowe)

* Zadbaj o czytelne komunikaty błędów i informację zwrotną w UI (np. toasty przy sukcesie/porażce operacji).
* Dodaj walidację po stronie backend (np. sprawdzanie długości pól, wymaganych pól).
* Logowanie aktywności admina (co i kiedy usuwał) będzie dodatkowym plusem.

---

## 🧾 Co należy przesłać

| Nazwa pliku                               | Opis |
|-------------------------------------------|------|
| `imie.nazwisko.nazwa-projektu.zip`        | Jedno archiwum zawierające katalogi `backend/` i `frontend/`, katalog `seed/` z plikiem `data.json` (co najmniej 100 rekordów `tasks` oraz dane kolekcji `users`), zrzut ekranu projektu oraz główny plik `README.md`. W nazwie archiwum podaj swoje imię, nazwisko i nazwę projektu. |


### 💬 Uwagi dotyczące zaliczenia

* Zaliczenie projektu odbywa się **ustnie**, w formie **rozmowy weryfikującej samodzielność wykonania**.
* Podczas zaliczenia może zostać zadane **krótkie zadanie praktyczne** do wykonania na miejscu.
* Projekt jest **sprawdzany pod kątem plagiatu** — niedozwolone jest kopiowanie kodu z innych źródeł lub od innych osób.
* Wymagana jest znajomość struktury i logiki własnego projektu oraz umiejętność omówienia działania backendu, frontendu, działania sesji, cookies, middleware i połączenia z bazą danych.
