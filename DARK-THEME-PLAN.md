# Ciemny motyw — plan i paleta

Stan na 2026-11-09. Dokument opisuje **co** zmienić i **jakie kolory** zastosować. Samo wdrożenie w plikach robimy w kolejnym kroku (sekcja „Kroki wdrożenia”).

---

## 1. Stan obecny (inwentaryzacja)

- Stack: Angular 21 + **Bootstrap 5.3.8** (CSS + bundle JS z `angular.json`). Bootstrap 5.3 ma wbudowany tryb ciemny przez atrybut `data-bs-theme="dark"` — wykorzystujemy go zamiast pisać wszystko od zera.
- Globalne tokeny są tylko w `frontend/src/styles.css` i jest ich 6: `--app-primary`, `--app-primary-dark`, `--app-ink`, `--app-muted`, `--app-surface`, `--app-border`.
- Poza tymi tokenami jest **~95 unikalnych, zahardkodowanych kolorów** (hex/rgba) rozsianych po plikach CSS:

| Plik | Liczba kolorów | Uwagi |
|---|---|---|
| `src/styles.css` | 32 | przełącznik zakresu wpisów, modale, karty panelu admina |
| `pages/dashboard/dashboard.css` | ~45 | **zminifikowany do jednej linii** — przed edycją sformatować |
| `pages/home/home.css` | 20 | hero z gradientem, podgląd „dashboardu” |
| `components/user-management/user-management.css` | 16 | wiersz prośby o reset hasła (pomarańczowy) |
| `components/category-management/category-management.css` | 8 | |
| `pages/login/login.css`, `pages/signup/signup.css` | 8 + 8 | prawie identyczne pliki |
| `components/password-reset-modal/password-reset-modal.css` | 6 | duplikuje style modala z `dashboard.css` |
| `app/app.css` | 5 | nagłówek/nawigacja — `#fff` zamiast tokenu |

- Klasy Bootstrapa z kolorem w HTML: `btn-light` (4×), `btn-primary` (3×), `alert-success` (3×), `alert-danger` (3×), `btn-outline-secondary` (2×), `btn-danger` (1×). Brak stylów inline (`style=`) i kolorów w plikach `.ts` — to dobra wiadomość.
- **CSP w `index.html` ma `script-src 'self'`** — nie można użyć inline `<script>` do ustawienia motywu przed renderem; trzeba osobnego pliku `.js` (patrz krok 3).

---

## 2. Architektura motywu

1. **Jeden atrybut steruje wszystkim:** `<html data-bs-theme="light|dark">`. Bootstrap sam przełączy swoje komponenty (alerty, formularze, `btn-outline-*`), a nasze tokeny nadpiszemy w selektorze `[data-bs-theme="dark"]`.
2. **Tokeny semantyczne zamiast kolorów:** każdy hardkodowany kolor zamieniamy na zmienną `--app-*` opisującą *rolę* (tło karty, tekst drugorzędny, status „w toku”…), a nie odcień. W jasnym motywie zmienne mają **dokładnie dzisiejsze wartości** → jasny motyw wygląda identycznie jak teraz.
3. **Wybór użytkownika:** `ThemeService` (signal) z trzema stanami: `light` / `dark` / `system`. Zapis w `localStorage` (`pawdesk-theme`), domyślnie `system` (`prefers-color-scheme`).
4. **Bez „mignięcia” jasnego motywu:** mały skrypt `public/theme-init.js` ładowany synchronicznie w `<head>` ustawia `data-bs-theme` zanim Angular wystartuje (zgodne z CSP, bo to `'self'`).
5. `color-scheme: light` / `dark` na `:root`, żeby scrollbary, autofill i natywne kontrolki też były ciemne.

---

## 3. Paleta — tokeny

Kierunek: **ciemny granat/stalowy z turkusowym akcentem** — ta sama tożsamość marki (teal `#1c6d86`), ale tło nie jest czysto czarne, tylko lekko niebiesko-zielone, żeby pasowało do akcentu. Kontrasty policzone wg WCAG 2.2.

### 3.1 Powierzchnie i tekst

| Token | Rola | Jasny (obecny) | Ciemny |
|---|---|---|---|
| `--app-bg` | tło strony (`body`) | `#f8fbfc` | `#0f1a21` |
| `--app-surface` | karty, nagłówek, modale, panele | `#ffffff` | `#16242d` |
| `--app-surface-muted` | stopka modala, panel wiadomości, pola formularzy auth | `#f8fbfc` | `#122028` |
| `--app-surface-subtle` | puste stany (`.category-empty`, `.user-empty`) | `#fbfdfe` | `#132129` |
| `--app-tint` | jasnoturkusowe tła: ikony, etykiety, `admin-account-label`, `.entry-category` | `#e8f4f6` | `#173943` |
| `--app-tint-strong` | hover tła tintu, avatar wiadomości | `#dceff1` | `#1d4652` |
| `--app-border` | standardowe obramowanie | `#e3ecef` | `#253842` |
| `--app-border-subtle` | separatory wewnątrz kart (`#eef3f4`, `#e6eff0`, `#e8eff1`) | `#e8eff1` | `#1f313a` |
| `--app-border-strong` | hover kart/wierszy, przerywane ramki (`#c9dfe4`, `#cbdde1`, `#b9d8de`) | `#c9dfe4` | `#36525e` |
| `--app-input-border` | ramka pól formularza | `#d5e3e6` | `#2e4651` |
| `--app-ink` | tekst główny, nagłówki | `#173047` | `#e4eef2` |
| `--app-text-secondary` | treść wiadomości, etykiety checkboxów (`#445b68`, `#536873`) | `#445b68` | `#b4c5cc` |
| `--app-muted` | opisy, daty, liczniki | `#6d7f8b` | `#93a7b1` |
| `--app-placeholder` | placeholdery | `#a1b1b8` | `#6a808a` |
| `--app-disabled` | pasek zamkniętego wpisu (`#a9bac0`), wyłączona karta | `#a9bac0` | `#4e626c` |

### 3.2 Akcent (marka)

W ciemnym motywie rozdzielamy „wypełnienie przycisku” od „tekstu akcentowego”, bo jeden odcień nie spełni obu kontrastów.

| Token | Rola | Jasny | Ciemny | Kontrast (ciemny) |
|---|---|---|---|---|
| `--app-primary` | wypełnienie przycisków, aktywny przełącznik | `#1c6d86` | `#1f7f9b` | biały tekst 4,6:1 ✔ |
| `--app-primary-hover` *(dziś `--app-primary-dark`)* | hover wypełnienia | `#15546a` | `#196e87` | biały tekst 5,8:1 ✔ |
| `--app-on-primary` | tekst na przycisku | `#ffffff` | `#ffffff` | — |
| `--app-accent` | linki, kickery, ikony, strzałki, `entry-messages-button` | `#1c6d86` | `#5fbfd8` | na `--app-surface` 7,5:1 ✔ |
| `--app-accent-strong` | hover linków, tekst na `--app-tint` | `#15546a` | `#8ad3e6` | ✔ |
| `--app-focus-ring` | obwódka focus | `rgba(28,109,134,.25)` | `rgba(95,191,216,.4)` | — |

> `--app-primary-dark` jest dziś używany w dwóch rolach (hover tła **i** ciemniejszy tekst na jasnym tincie). Przy wdrożeniu rozdzielamy na `--app-primary-hover` i `--app-accent-strong`.

### 3.3 Kolory statusów

Wzór: w ciemnym motywie tło = przyciemniony, mało nasycony odcień; tekst = jaśniejsza, nasycona wersja.

| Grupa | Token (bg / text / border) | Jasny | Ciemny |
|---|---|---|---|
| **Sukces / zamknięte** (`entry-status--closed`, `--success`, `closed-entry-note`, `auth-message--success`) | `--app-success-bg` / `-text` / `-border` | `#e4f5ee` / `#2f806a` / `#d9ecdf` | `#16332b` / `#5fcfa5` / `#22503f` |
| **W toku / ostrzeżenie** (`entry-status--in-progress`, `user-role--admin`) | `--app-warning-bg` / `-text` / `-border` | `#fff1d9` / `#a96721` / `#f0c987` | `#33291a` / `#f0b65c` / `#5a4423` |
| **Błąd / usuń** (`--danger`, `auth-message--error`, `section-kicker--danger`) | `--app-danger-bg` / `-text` / `-border` | `#fff1f1` / `#b43b3b` / `#f2d8d8` | `#3a1d1f` / `#f08a8a` / `#5c2a2d` |
| **Prośba o reset hasła** (`user-row--password-request`, `user-request-badge`) | `--app-attention-bg` / `-border` / `-badge-bg` / `-badge-text` | `#fff7e6` / `#f0c987` / `#ffe2b0` / `#8a4f0a` | `#2a2213` / `#6b5226` / `#4a3415` / `#ffcf85` |
| **Fiolet** (karta „Użytkownicy” w panelu admina) | `--app-violet-bg` / `-text` | `#f1eef9` / `#7668a6` | `#2a2540` / `#b3a8e0` |
| **Pomarańcz** (karta „Kategorie”) | `--app-orange-bg` / `-text` | `#fff1df` / `#b5792c` | `#352816` / `#e6a65a` |

Warianty hover (`#e5f5ea`, `#ffe9e9`, `#e3f0f4`…) w ciemnym motywie robimy jako **lekkie rozjaśnienie** tła (`color-mix(in srgb, var(--app-success-bg) 85%, white)`) zamiast osobnych tokenów — mniej zmiennych do utrzymania.

### 3.4 Cienie, backdrop, gradient

| Token | Jasny | Ciemny |
|---|---|---|
| `--app-shadow-sm` | `0 5px 16px rgba(23,48,71,.035)` | `0 5px 16px rgba(0,0,0,.25)` |
| `--app-shadow-md` | `0 10px 28px rgba(23,48,71,.05)` | `0 10px 28px rgba(0,0,0,.35)` |
| `--app-shadow-lg` | `0 22px 50px rgba(23,48,71,.1)` | `0 22px 50px rgba(0,0,0,.5)` |
| `--app-shadow-modal` | `0 24px 70px rgba(13,35,48,.24)` | `0 24px 70px rgba(0,0,0,.6)` |
| `--app-backdrop` | `rgba(15,36,49,.72)` | `rgba(3,8,12,.78)` |
| `--app-hero-gradient` | `linear-gradient(120deg,#eaf7f8 0%,#f5fbfc 58%,#edf4f8 100%)` | `linear-gradient(120deg,#13303a 0%,#142730 58%,#16283a 100%)` |
| `--app-hero-border` | `#dbecef` | `#23414b` |

W ciemnym motywie cienie są słabo widoczne — głębię dają głównie różnice jasności powierzchni (`bg` → `surface` → `tint`) i obramowania. To celowe.

---

## 4. Kroki wdrożenia (do zrobienia później)

### Krok 1 — Fundament tokenów (`src/styles.css`)
- [ ] Dodać wszystkie tokeny z sekcji 3 do `:root` z **obecnymi** wartościami (jasny motyw bez zmian wizualnych).
- [ ] Dodać blok `[data-bs-theme="dark"] { … }` z wartościami ciemnymi + `color-scheme: dark`.
- [ ] Zmapować zmienne Bootstrapa na nasze w obu motywach: `--bs-body-bg: var(--app-bg)`, `--bs-body-color: var(--app-ink)`, `--bs-border-color: var(--app-border)`, `--bs-secondary-color: var(--app-muted)`, `--bs-link-color: var(--app-accent)`.
- [ ] Zostawić `--app-primary-dark` jako alias (`var(--app-primary-hover)`) do czasu migracji wszystkich plików, potem usunąć.

### Krok 2 — Podmiana kolorów w CSS (największa część pracy)
Zasada: **każdy hex/rgba poza blokiem tokenów zamieniamy na `var(--app-…)`** wg tabel z sekcji 3. Kolejność:
- [ ] `src/styles.css` — `.entry-scope-switch`, `.dashboard-modal`, `.admin-dashboard-card*` (32 kolory).
- [ ] `pages/dashboard/dashboard.css` — **najpierw sformatować** (Prettier, `npx prettier --write`), potem podmiana ~45 kolorów: przyciski akcji, statusy, karty wpisów, panel wiadomości, modale, formularze.
- [ ] `app/app.css` — `.app-header`, `.app-nav__links` (mobile) `#fff` → `--app-surface`; `#ffffff` na przyciskach → `--app-on-primary`.
- [ ] `pages/home/home.css` — gradient hero, podgląd dashboardu, statusy w podglądzie.
- [ ] `pages/login/login.css`, `pages/signup/signup.css`.
- [ ] `components/user-management/user-management.css`, `components/category-management/category-management.css`.
- [ ] `components/password-reset-modal/password-reset-modal.css`.
- [ ] Na koniec weryfikacja: `grep -rEn "#[0-9a-fA-F]{3,8}\b|rgba?\(" frontend/src --include=*.css` powinien zwrócić **tylko** linie z bloków tokenów w `styles.css`.

### Krok 3 — Logika przełączania
- [ ] `frontend/public/theme-init.js` — czyta `localStorage['pawdesk-theme']`, w razie `system`/braku sprawdza `matchMedia('(prefers-color-scheme: dark)')`, ustawia `document.documentElement.dataset.bsTheme`. Owinąć w `try/catch` (tryb prywatny).
- [ ] `index.html` — `<script src="theme-init.js"></script>` w `<head>` **przed** stylami; dodać `<meta name="color-scheme" content="light dark">`. CSP nie wymaga zmian.
- [ ] `src/app/services/theme.ts` — `ThemeService`: `signal<'light'|'dark'|'system'>`, `effect` zapisujący do `localStorage` i ustawiający atrybut, nasłuch na `matchMedia(...).addEventListener('change')` gdy wybrano `system`.
- [ ] `src/app/services/theme.spec.ts` — testy (vitest + jsdom): domyślnie `system`, zapis/odczyt `localStorage`, ustawianie `data-bs-theme`, reakcja na zmianę preferencji systemu, odporność na wyjątek z `localStorage`.

### Krok 4 — Przełącznik w UI
- [ ] `app/app.html` + `app/app.ts` — przycisk w `.app-nav__links` (przed „Wyloguj”/„Logowanie”), ikona słońce/księżyc (inline SVG, `currentColor`), `aria-label="Przełącz motyw"`, `aria-pressed`. Cykl: jasny → ciemny → systemowy (albo prosty toggle jasny/ciemny + „systemowy” tylko jako domyślny — do decyzji).
- [ ] `app/app.css` — styl przycisku zgodny z nawigacją; w menu mobilnym pełna szerokość jak pozostałe linki.

### Krok 5 — Klasy Bootstrapa w HTML
- [ ] `btn-light` jest w Bootstrapie **zawsze jasny**, także w trybie ciemnym. W `.dashboard-modal` jest już nadpisany w `styles.css` — wystarczy podmienić tam kolory na tokeny (`--app-surface`, `--app-border`, `--app-accent-strong`). Sprawdzić, czy wszystkie 4 użycia (`confirm-dialog`, `entry-form-modal`, `message-form-modal`, `password-reset-modal`) są wewnątrz `.dashboard-modal`; jeśli nie — dodać klasę lub nadpisanie.
- [ ] `alert-success` / `alert-danger` / `btn-outline-secondary` / `btn-danger` — Bootstrap obsłuży sam; sprawdzić wizualnie kółka w `.dashboard-alert span` (podmienić na tokeny statusów).

### Krok 6 — Drobiazgi i jakość
- [ ] Wyłączyć animacje przy przełączaniu: na czas zmiany dodać klasę `theme-switching` z `* { transition: none !important }` (inaczej karty „przepływają” kolorem przez 200 ms).
- [ ] Autofill w Chrome w ciemnym motywie (żółte/białe tło pól) — `color-scheme: dark` zwykle wystarcza; jeśli nie, `input:-webkit-autofill { -webkit-box-shadow: 0 0 0 1000px var(--app-surface-muted) inset; -webkit-text-fill-color: var(--app-ink); }`.
- [ ] Favicon / brand mark (`.app-brand__mark`) — ok, używa `--app-primary`.
- [ ] Sprawdzić kontrast w DevTools (Lighthouse → Accessibility) na stronach: home, login, signup, dashboard (user i admin), modale, zarządzanie użytkownikami/kategoriami.
- [ ] Opcjonalnie (przy okazji): wspólny plik dla duplikatów — `login.css`/`signup.css` oraz style modala w `password-reset-modal.css` vs `dashboard.css`. Zmniejszy liczbę miejsc do edycji tokenów.

### Krok 7 — Testy
- [ ] Unit: `ThemeService` (krok 3) + test komponentu `App`, że przycisk zmienia `data-bs-theme` i `aria-pressed`.
- [ ] Istniejące testy (`npm test` we `frontend/`) muszą przejść bez zmian — tokeny nie zmieniają struktury DOM.
- [ ] Ręcznie: przeładowanie strony w ciemnym motywie → brak białego błysku; zmiana motywu systemu przy ustawieniu „systemowy”.

---

## 5. Szacunek

| Krok | Pliki | Pracochłonność |
|---|---|---|
| 1. Tokeny | 1 | mała |
| 2. Podmiana kolorów | 9 CSS | **duża** (~95 miejsc, mechaniczna) |
| 3. Logika | 4 nowe/zmienione | średnia |
| 4. Przełącznik UI | 3 | mała |
| 5. Bootstrap | 1–4 | mała |
| 6–7. Jakość, testy | — | średnia |

Kroki 1 + 2 można zrobić i scommitować osobno — po nich jasny motyw wygląda identycznie, a ciemny działa po ręcznym ustawieniu `data-bs-theme="dark"` w DevTools. Kroki 3–4 dokładają przełącznik.
