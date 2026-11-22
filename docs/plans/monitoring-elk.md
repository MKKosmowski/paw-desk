# Plan: monitoring logów (Elasticsearch + Kibana + Filebeat)

Plan napisany tak, żeby mógł go podjąć inny agent bez czytania wcześniejszej
rozmowy. Przed implementacją przeczytaj `CLAUDE.md` i `AGENTS.md` (projekt
edukacyjny: prosty kod, styl jak w projekcie, mały diff, bez nowych paczek npm).

Status: **zaplanowane (2026-11-22), nic nie zaimplementowano.** Decyzje z
sekcji „Decyzje" są ustalone z użytkownikiem; jeśli użytkownik później coś
zmieni, jego wersja wygrywa nad tym planem. Cel to **minimalny setup do
pokazania, jak działa narzędzie**, a nie pełny system produkcyjny.

## User story

Jako **administrator serwera** chcę przeglądać w Kibanie logi aplikacji
(zapytania HTTP, błędy, akcje użytkowników, ruch nginx, logi MongoDB), aby
widzieć, co dzieje się na produkcji, i pokazać, jak działa ten stos.

Kryteria akceptacji:

1. `docker compose up -d --build` (plik `docker-compose.yml`, produkcja) uruchamia dodatkowo `elasticsearch`, `kibana`,
   `filebeat`. `docker-compose.dev.yml` **nie jest zmieniany**.
2. Backend wypisuje na stdout/stderr jedną linię JSON na: każde zapytanie HTTP,
   każdy błąd, każde zdarzenie `logActivity` (zapis do Mongo zostaje bez zmian).
3. nginx pisze access log w JSON.
4. Docker wysyła logi kontenerów `mongo`, `backend`, `nginx` sterownikiem
   `syslog` (UDP) do Filebeata; Filebeat zapisuje je w Elasticsearch.
5. Kibana jest dostępna tylko na `127.0.0.1:5601` serwera (tunel SSH); README
   opisuje, jak wejść.
6. Elasticsearch nie jest osiągalny z zewnątrz ani z kontenera backendu.
7. Logi starsze niż 7 dni są usuwane (polityka ILM).
8. Brak nowych zależności npm, brak nowych zmiennych w `.env`.

## Decyzje

| Temat | Decyzja |
|---|---|
| Transport logów | stdout kontenera → sterownik Dockera `syslog` (UDP) → Filebeat. **Bez** `docker.sock` i bez montowania `/var/lib/docker`. |
| Logstash | nie używamy |
| Bezpieczeństwo ES | `xpack.security.enabled=false` – akceptowalne, bo ES i Kibana są tylko w sieciach wewnętrznych, a Kibana tylko na `127.0.0.1` |
| Dostęp do Kibany | tunel SSH (`ssh -L 5601:localhost:5601 <użytkownik>@<IP-serwera>`) |
| Retencja | ILM: usuwanie po 7 dniach |
| Dashboardy | wyklikane ręcznie w Kibanie – **nie** robimy eksportu `.ndjson` |
| `vm.max_map_count` | już ustawione na serwerze przez właściciela – tylko wzmianka w README |
| Wersja Elastic | jeden, ten sam tag dla trzech obrazów: `9.1.0` (możesz podnieść do nowszego 9.x, jeśli sprawdzisz, że tag istnieje dla wszystkich trzech obrazów) |
| Budżet RAM | ES 1 GB (heap 512 MB), Kibana 1 GB, Filebeat 200 MB; razem z aplikacją ≈ 3,35 GB (twardy limit użytkownika: 3,5 GB) |

## Jak to działa (żeby rozumieć konfigurację)

```
backend/nginx/mongo ──stdout──► dockerd (host) ──UDP syslog──► filebeat 172.28.0.20:5140
                                                                    │ sieć monitoring (internal)
                                                                    ▼
                                    kibana ◄──────────────── elasticsearch
                                 127.0.0.1:5601
```

- Logi przez syslog wysyła **daemon Dockera z hosta**, nie kontener. Dlatego
  Filebeat musi mieć stały adres w sieci, do której host ma trasę: sieć `front`
  (nie‑wewnętrzna), IP `172.28.0.20` (nginx ma już `172.28.0.10`). Port 5140
  **nie** jest publikowany (`ports`), więc z internetu jest nieosiągalny.
- UDP: kontener startuje nawet wtedy, gdy Filebeat jeszcze nie działa (przy TCP
  start kontenera by się nie powiódł). Logi z pierwszych sekund mogą zginąć – OK.
- `docker compose logs` dalej działa (Docker domyślnie trzyma lokalną kopię
  logów przy innych sterownikach – „dual logging").
- Sieć `back` ma `internal: true`, a z sieci wewnętrznej nie da się opublikować
  portu. Dlatego ES/Kibana/Filebeat mają nową sieć wewnętrzną `monitoring`, a
  Kibana dodatkowo osobną zwykłą sieć `kibana` (tylko do opublikowania portu).
  Backend nie jest w sieci `monitoring`, więc nie widzi ES.
- `tag: "{{.Name}}"` – nazwa kontenera (np. `paw-project-backend-1`) trafia do
  pola `log.syslog.appname`. Po nim filtrujemy w Kibanie.
- Filebeat rozkłada JSON tylko z backendu i nginx do pól `app.*`. Logi Mongo
  zostają jako tekst w `message` (Mongo ma bardzo zmienne pola `attr`, które
  rozsadziłyby mapowanie w ES).

### Wspólne pola JSON (backend i nginx – te same nazwy = te same typy!)

| Pole | Typ | Backend | nginx |
|---|---|---|---|
| `time` | string ISO | ✔ | ✔ |
| `level` | string | ✔ | – |
| `message` | string | ✔ | – |
| `method` | string | zapytanie | ✔ |
| `path` | string | zapytanie (bez query) | – |
| `uri` | string | – | ✔ |
| `status` | **liczba** | zapytanie | ✔ |
| `durationMs` | liczba | zapytanie | – |
| `requestTime` | liczba (s) | – | ✔ |
| `bytes` | liczba | – | ✔ |
| `ip` | string | zapytanie | ✔ |
| `userAgent`, `referer` | string | – | ✔ |
| `userId`, `userLogin`, `targetType`, `action`, `targetId`, `details` | string | activity | – |
| `error`, `stack` | string | błąd | – |

Nie dodawaj pól o tej samej nazwie, a innym typie (np. `status` jako tekst) –
ES odrzuci takie dokumenty.

---

## Krok 1. Backend – logger

### 1.1 Nowy plik `backend/utils/logger.js`

```js
// Wypisuje jedną linię JSON. Na produkcji Docker przesyła ją do Filebeata,
// a stamtąd trafia do Elasticsearch (podgląd w Kibanie).
function info(message, fields) {
    console.log(JSON.stringify({
        time: new Date().toISOString(),
        level: "info",
        message,
        ...fields,
    }));
}

function error(message, err) {
    console.error(JSON.stringify({
        time: new Date().toISOString(),
        level: "error",
        message,
        error: err instanceof Error ? err.message : String(err),
        stack: err instanceof Error ? err.stack : undefined,
    }));
}

module.exports = {info, error};
```

(`JSON.stringify` pomija pola `undefined`, więc `stack` znika, gdy go nie ma.)

### 1.2 Nowy test `backend/utils/logger.test.js`

Styl jak w `backend/utils/activityLog.test.js` (`node:test`, `node:assert/strict`,
podmiana `console.log` / `console.error` i przywrócenie w `finally`). Dwa testy:

1. `info` wypisuje jedną linię, którą da się sparsować `JSON.parse`, z
   `level: "info"`, podanym `message`, przekazanymi polami i `time` w ISO.
2. `error` wypisuje `level: "error"`, `message`, `error` = `err.message` i
   niepuste `stack` dla `new Error("boom")`.

### 1.3 `backend/server.js`

- Dodaj `const logger = require("./utils/logger");` przy pozostałych `require`.
- **Zaraz po** `app.set("trust proxy", 1);` (przed `helmet`, żeby logować też
  odpowiedzi 429 z rate limitu) dodaj:

```js
// Każde zapytanie: jedna linia JSON (ścieżka bez query stringa, bez body).
app.use((req, res, next) => {
	const start = Date.now();
	const path = req.originalUrl.split("?")[0];
	res.on("finish", () => {
		logger.info("request", {
			method: req.method,
			path,
			status: res.statusCode,
			durationMs: Date.now() - start,
			ip: req.ip,
		});
	});
	next();
});
```

- ``console.log(`Listening on port ${PORT}`)`` → ``logger.info(`Listening on port ${PORT}`);``
- `console.error("Nie udało się połączyć z bazą danych: ", err.message)` →
  `logger.error("Nie udało się połączyć z bazą danych", err);`

Plik używa tabulatorów – zachowaj wcięcia.

### 1.4 `backend/utils/activityLog.js`

- `const logger = require("./logger");`
- W `try`, **po** `await db.collection("logs").insertOne({...})` dopisz:

```js
logger.info("activity", {
    userId: String(user.id),
    userLogin: user.login,
    targetType,
    action,
    targetId: String(targetId),
    details: details ?? "",
});
```

  (Nie przekazuj do loggera obiektu podanego do `insertOne` – sterownik Mongo
  dopisuje do niego `_id`.)
- `console.error("Nie udało się zapisać logu aktywności", err);` →
  `logger.error("Nie udało się zapisać logu aktywności", err);`
- `activityLog.test.js` **nie zmieniaj** – podmienia `console.error`, a logger
  wywołuje `console.error`, więc test dalej działa. Dodatkowe linie z
  `console.log` w wyniku testów są OK.

### 1.5 Zamiana `console.error` w trasach

W każdym pliku poniżej dodaj na górze require loggera i zamień każde
`console.error(<zmienna>)` na `logger.error("Błąd obsługi zapytania", <zmienna>);`
(zachowaj nazwę zmiennej: `err`, `error`, `regenerateError`, `saveError`).

| Plik | require |
|---|---|
| `backend/routes/tools.js` | `const logger = require("../utils/logger");` |
| `backend/routes/categories/public.js`, `categories/router.js` | `const logger = require("../../utils/logger");` |
| `backend/routes/entries/entryById.js`, `entryImage.js`, `getEntries.js`, `messages.js` | `const logger = require("../../utils/logger");` |
| `backend/routes/logs/router.js` | `const logger = require("../../utils/logger");` |
| `backend/routes/user/login.js`, `passwordReset.js`, `registration.js`, `router.js` | `const logger = require("../../utils/logger");` |

Sprawdź, czy w tych plikach nie ma już zmiennej `logger` (konflikt nazw).
Zakomentowanej linii `// console.log(foundUser);` w `login.js` nie ruszaj.
Na koniec `grep -rn "console\." backend --include=*.js | grep -v node_modules`
powinien pokazać tylko `utils/logger.js`, testy i komentarz w `login.js`.

---

## Krok 2. nginx – access log w JSON

`frontend/nginx.conf` jest dołączany wewnątrz bloku `http` (kopiowany do
`/etc/nginx/conf.d/default.conf`), więc `log_format` może stać na górze pliku,
**przed** `server {`:

```nginx
# Access log jako jedna linia JSON (trafia do Kibany przez Filebeat).
log_format json escape=json '{"time":"$time_iso8601","ip":"$remote_addr",'
    '"method":"$request_method","uri":"$request_uri","status":$status,'
    '"bytes":$body_bytes_sent,"requestTime":$request_time,'
    '"userAgent":"$http_user_agent","referer":"$http_referer"}';
```

W bloku `server { ... }` (np. pod `server_tokens off;`):

```nginx
    access_log /dev/stdout json;
```

`status`, `bytes`, `requestTime` są celowo bez cudzysłowów (liczby). Nic więcej
w pliku nie zmieniaj. `frontend/Dockerfile` zostaje bez zmian.

---

## Krok 3. `docker-compose.yml`

### 3.1 Logowanie w istniejących usługach

W usługach `mongo`, `backend` i `nginx` dodaj (na poziomie usługi, np. pod
`restart:`) ten sam blok:

```yaml
    logging:
      driver: syslog
      options:
        syslog-address: "udp://172.28.0.20:5140"
        syslog-format: rfc5424
        tag: "{{.Name}}"
        mode: non-blocking
```

Nie dodawaj go do `elasticsearch`, `kibana`, `filebeat` (ich logi zostają w
`docker compose logs`, bez pętli).

### 3.2 Nowe usługi (dopisz pod `nginx`)

```yaml
  elasticsearch:
    image: docker.elastic.co/elasticsearch/elasticsearch:9.1.0
    restart: unless-stopped
    environment:
      discovery.type: single-node
      xpack.security.enabled: "false"
      xpack.ml.enabled: "false"
      ES_JAVA_OPTS: "-Xms512m -Xmx512m"
    volumes:
      - es-data:/usr/share/elasticsearch/data
    healthcheck:
      test: ["CMD-SHELL", "curl -fs 'http://localhost:9200/_cluster/health?wait_for_status=yellow&timeout=5s' || exit 1"]
      interval: 15s
      timeout: 10s
      retries: 20
      start_period: 60s
    security_opt:
      - no-new-privileges:true
    networks:
      - monitoring
    deploy:
      resources:
        limits:
          memory: 1G
          cpus: "1.0"

  kibana:
    image: docker.elastic.co/kibana/kibana:9.1.0
    restart: unless-stopped
    environment:
      ELASTICSEARCH_HOSTS: http://elasticsearch:9200
      NODE_OPTIONS: "--max-old-space-size=600"
    # tylko z samego serwera – wejście przez tunel SSH (README)
    ports:
      - "127.0.0.1:5601:5601"
    depends_on:
      elasticsearch:
        condition: service_healthy
    security_opt:
      - no-new-privileges:true
    networks:
      - monitoring
      - kibana
    deploy:
      resources:
        limits:
          memory: 1G
          cpus: "1.0"

  filebeat:
    image: docker.elastic.co/beats/filebeat:9.1.0
    restart: unless-stopped
    # --strict.perms=false: plik konfiguracji jest montowany z hosta (inny właściciel)
    command: ["filebeat", "-e", "--strict.perms=false"]
    volumes:
      - ./filebeat/filebeat.yml:/usr/share/filebeat/filebeat.yml:ro
      - ./filebeat/ilm-policy.json:/usr/share/filebeat/ilm-policy.json:ro
    depends_on:
      elasticsearch:
        condition: service_healthy
    security_opt:
      - no-new-privileges:true
    networks:
      # stały adres, na który daemon Dockera (host) wysyła logi syslog
      front:
        ipv4_address: 172.28.0.20
      monitoring:
    deploy:
      resources:
        limits:
          memory: 200M
          cpus: "0.25"
```

Nie dodawaj `cap_drop: ALL` do obrazów Elastic (ryzyko, że nie wystartują; nie
jest wymagane do demo).

### 3.3 Sieci i wolumeny

W `networks:` dopisz:

```yaml
  monitoring:
    internal: true
  kibana:
```

W `volumes:` dopisz `es-data:`.

Mongo/backend/nginx **nie** dostają `depends_on` na filebeat (UDP tego nie wymaga).

---

## Krok 4. Konfiguracja Filebeata (nowy katalog `filebeat/` w głównym katalogu repo)

### 4.1 `filebeat/filebeat.yml`

```yaml
# Odbiera logi kontenerów wysyłane przez Dockera (sterownik syslog, UDP)
# i zapisuje je w Elasticsearch.
filebeat.inputs:
  - type: udp
    host: "0.0.0.0:5140"
    max_message_size: 64KiB

processors:
  # Rozbiera nagłówek syslog: nazwa kontenera trafia do log.syslog.appname,
  # a sama linia logu zostaje w polu message.
  - syslog:
      field: message
      format: rfc5424
  # Backend i nginx logują JSON – rozkładamy go do pól app.*.
  # Logi MongoDB zostają jako tekst.
  - decode_json_fields:
      when:
        regexp:
          log.syslog.appname: "backend|nginx"
      fields: ["message"]
      target: "app"

output.elasticsearch:
  hosts: ["http://elasticsearch:9200"]

# Jeden węzeł ES – bez replik (inaczej indeks ma status yellow).
setup.template.settings:
  index.number_of_replicas: 0

# Retencja: nadpisuje domyślną politykę "filebeat" naszą (usuwanie po 7 dniach).
setup.ilm.overwrite: true
setup.ilm.policy_file: "/usr/share/filebeat/ilm-policy.json"
```

### 4.2 `filebeat/ilm-policy.json`

```json
{
  "policy": {
    "phases": {
      "hot": {
        "actions": {
          "rollover": {
            "max_age": "1d",
            "max_primary_shard_size": "1gb"
          }
        }
      },
      "delete": {
        "min_age": "7d",
        "actions": {
          "delete": {}
        }
      }
    }
  }
}
```

**Jeśli** w wybranej wersji Filebeat odrzuci `setup.ilm.*` (błąd w
`docker compose logs filebeat`), usuń te dwie linie oraz plik
`ilm-policy.json` (i jego montowanie w compose) i opisz w README ręczny krok:
Kibana → Stack Management → Index Lifecycle Policies → `filebeat` → dodaj fazę
Delete po 7 dniach. Nie kombinuj z innymi obejściami – zapytaj użytkownika.

---

## Krok 5. Wdrożenie – **bez zmian**

Wdrożenie (skopiowanie plików projektu na serwer i `docker compose up -d --build`)
nie wymaga zmian: nowy katalog `filebeat/` trafi na serwer razem z resztą
repozytorium, a `docker compose up -d --build` sam pobierze obrazy Elastic i
odtworzy kontenery ze zmienionym `logging`. Dane ES leżą w wolumenie
`es-data`. Nie ma nowych sekretów ani plików poza gitem. Pierwsze wdrożenie
potrwa dłużej (pobieranie ok. 2 GB obrazów) – to normalne.

`.env.example`, `.gitignore`, `docker-compose.dev.yml`, `docs/api/` – bez zmian
(brak nowych zmiennych i endpointów).

---

## Krok 6. README

1. W sekcji `### Uruchomienie w Dockerze (LAN)` dopisz jedno zdanie: produkcyjny
   compose uruchamia też Elasticsearch, Kibanę i Filebeat (ok. 2,2 GB RAM
   więcej) – opis w sekcji „Monitoring".
2. Po sekcji `### Wdrożenie na serwer` dodaj sekcję
   `### Monitoring (Elasticsearch + Kibana)`, krótko:
   - co działa: Docker wysyła logi `mongo`, `backend`, `nginx` (syslog/UDP) do
     Filebeata, ten zapisuje je w Elasticsearch, przegląda się je w Kibanie;
     tylko w `docker-compose.yml` (nie w dev);
   - wymaganie hosta (jednorazowo): `vm.max_map_count=262144`
     (`sudo sysctl -w vm.max_map_count=262144` oraz wpis w `/etc/sysctl.d/`);
   - wejście do Kibany przez tunel (Kibana jest tylko na `127.0.0.1` serwera):

     ```bash
     ssh -L 5601:localhost:5601 <użytkownik>@<IP-serwera>
     ```

     potem w przeglądarce `http://localhost:5601` (pierwszy start Kibany
     może trwać kilka minut);
   - pierwsze kroki: Discover → utwórz data view `filebeat-*` (pole czasu
     `@timestamp`); kontener w polu `log.syslog.appname`, pola aplikacji w
     `app.*` (np. `app.status >= 500`, `app.message : "activity"`);
   - retencja: 7 dni (polityka ILM `filebeat`);
   - diagnostyka: `docker compose logs filebeat`, `docker compose ps`.

Nie powielaj w README listy endpointów.

---

## Krok 7. Weryfikacja

Lokalnie (Windows):

```bash
cd backend && npm test
docker compose config --quiet   # z głównego katalogu; poprawność składni compose
```

Pełnego stosu nie testuj lokalnie – sterownik syslog wymaga, żeby daemon
Dockera dosięgał IP kontenera, a Docker Desktop działa tu inaczej niż Linux.

Na serwerze (wykonuje właściciel po deployu – wypisz mu tę listę w podsumowaniu):

1. `docker compose ps` – `elasticsearch` healthy, reszta `running`.
2. `docker compose logs filebeat` – brak błędów połączenia z ES.
3. Tunel + Kibana → Discover `filebeat-*` – widać wpisy z
   `log.syslog.appname` = backend/nginx/mongo, a dla backendu/nginx pola `app.*`.
4. Stack Management → Index Lifecycle Policies → `filebeat` ma fazę Delete 7d.
5. `docker stats --no-stream` – zużycie RAM w limitach.

Jeśli w Kibanie nic nie ma: na hoście `echo test | nc -u -w1 172.28.0.20 5140`
i sprawdź, czy wpis „test" pojawił się w Discover (jeśli tak – problem w
`logging` usług; jeśli nie – w Filebeacie/sieci).
Jeśli ES nie startuje: `docker compose logs elasticsearch` (najczęściej:
`vm.max_map_count`, zajętość dysku > 85%, za mało pamięci).

## Poza zakresem

- dashboardy i wizualizacje (właściciel wyklika je ręcznie),
- zmiany w `docker-compose.dev.yml`, frontendzie Angular, `docs/api/`,
- uwierzytelnianie w ES/Kibanie, Logstash, alerty,
- nowe paczki npm.
