# Audyt Part 8 — gotowość produkcyjna

Data audytu: 2026-12-17  
Zakres: repozytorium aplikacji, launcher, strony HTML, `github-worker.js`, konfiguracja Workers oraz testy lokalne.

## Status

**Aplikacja nie jest jeszcze pełną, produkcyjną platformą CS2.** Obecny projekt to launcher i aplikacja WebView z lokalnymi funkcjami demonstracyjnymi oraz Workerem obsługującym wspólną galerię kart przez GitHub. Nie ma backendu kont, trwałej bazy użytkowników ani serwerowej ekonomii. Nie należy przedstawiać funkcji demonstracyjnych jako zabezpieczonych transakcji lub prawdziwej platformy handlowej.

## 1. Wykonane prace

- Dodano wspólne nagłówki bezpieczeństwa dla odpowiedzi JSON Workera: `nosniff`, ograniczenie referrera, CSP dla odpowiedzi API oraz `no-store`.
- Dodano limit rozmiaru danych odczytywany ze strumienia żądania. Limit działa także, gdy klient pominie `Content-Length`.
- Dodano egzekwowanie limitów zapytań przez Cloudflare Rate Limiting Bindings: odczyt galerii 120/min, wysyłanie kart 8/min, usuwanie kart 5/min na klucz IP. Do limitera trafia skrót IP.
- Dodano konfigurację bindingów w `wrangler.toml`. Worker odrzuca operację kodem 503, jeśli binding nie jest dostępny; nie przechodzi wtedy po cichu do nieograniczonego trybu.
- Rozszerzono lokalne testy o limity, brak konfiguracji, nagłówki API, brak `Content-Length` oraz parsowanie skryptów kolejnych stron.
- Workflow wydań uruchamia teraz testy Node przed budowaniem i publikacją aktualizacji; zmiany Workera, `wrangler.toml` i testów również uruchamiają workflow.

## 2. Status systemów

| Obszar | Status | Ustalenie |
|---|---|---|
| Worker: walidacja obrazów | **COMPLETED** | Przyjmuje PNG/JPG/WebP do 2 MB; teraz ogranicza też całe żądanie w trakcie odczytu. |
| Worker: podstawowa ochrona API | **COMPLETED** | Odpowiedzi API mają nagłówki bezpieczeństwa, a odczyt, zapis i usuwanie wymagają bindingów limitujących. |
| Konfiguracja Cloudflare Rate Limiting | **NEEDS CONFIGURATION** | Bindingi są opisane w `wrangler.toml`, ale trzeba wdrożyć tę konfigurację do produkcyjnego Workera. Sprawdź, czy namespace ID 5281901–5281903 nie są już używane na koncie. |
| Wdrożenie Workera | **NEEDS CONFIGURATION** | Workflow GitHub publikuje aktualizacje aplikacji/launchera, ale nie wdraża `github-worker.js`. Sama aktualizacja aplikacji nie zmieni Workera. |
| Sekrety | **NEEDS CONFIGURATION** | `GITHUB_TOKEN` i `ADMIN_DELETE_TOKEN` muszą być sekretami Workera. Wcześniejszy klucz administratora był słaby i pojawił się w konfiguracji jako zwykła zmienna; zmień go na losowy sekret o wysokiej entropii i nie umieszczaj w repozytorium ani zrzutach ekranu. Sprawdź i w razie potrzeby unieważnij wcześniej ujawniony token GitHub. |
| Logowanie launchera | **BLOCKED** | Hasło jest porównywane w kodzie HTML klienta. Każdy użytkownik może odczytać je z plików aplikacji; nie jest to uwierzytelnianie ani zabezpieczenie danych. Potrzebny jest serwer kont i sesji. |
| Konta i role | **BLOCKED** | Nie ma serwerowej rejestracji, sesji ani ról Owner/Admin/Moderator. Klucz usuwania galerii jest wspólnym sekretem typu bearer, nie pełnym RBAC. |
| CS2, skrzynki i upgrade | **BLOCKED** | Wyniki i stan CR są lokalne/demonstracyjne. Nie ma serwerowego RNG, atomowej aktualizacji salda, kontroli własności ani odpornego na powtórzenie backendu. Nie wolno używać tego do prawdziwych środków ani przedmiotów. |
| Baza danych | **BLOCKED** | Projekt nie zawiera bazy danych dla kont, ekonomii, zgłoszeń, powiadomień ani historii administracyjnej. |
| Kopie zapasowe | **NEEDS CONFIGURATION** | Istnieją lokalne eksporty danych w części aplikacji oraz archiwum metadanych kart w GitHub. Nie ma automatycznych, weryfikowanych kopii bazy ani przetestowanego odtwarzania. Archiwum metadanych karty nie jest kopią całego systemu. |
| Support i powiadomienia | **BLOCKED** | Widoki i zapisy są lokalne. Brak centralnych zgłoszeń, odpowiedzi administratora i współdzielonego centrum powiadomień. |
| Monitoring i alerty | **NEEDS CONFIGURATION** | Nie dodano centralnego monitoringu ani alertów. Cloudflare może zbierać dane po włączeniu i skonfigurowaniu Logs/Observability; nie zostało to sprawdzone w produkcji. |
| Prywatność i warunki | **NEEDS TESTING** | Aplikacja informuje, że CR i ceny są demonstracyjne, a katalog CS2 nie jest powiązany z Valve. Brakuje zweryfikowanych regulaminu, polityki prywatności, zasad retencji i procedury usuwania/eksportu kont. |
| Dostępność | **NEEDS TESTING** | W kodzie są widoczne stany focus, część opisów ARIA i obsługa reduced motion. Nie wykonano audytu WCAG 2.2 AA ani testów czytników ekranu. |
| Wydajność | **NEEDS TESTING** | Występują lazy loading i ograniczenia animacji w części widoków. Nie wykonano pomiarów Core Web Vitals ani testów urządzeń mobilnych i słabszych komputerów. |
| Testy | **NEEDS TESTING** | Lokalnie zaliczyło 19 testów Node: składnia skryptów, wybrane zachowania Workera i statyczne sprawdzenia funkcji CS2. Workflow wydania uruchamia teraz tę samą komendę. To nie są testy pełnego UI ani testy produkcyjnej konfiguracji Cloudflare. |
| Testy Playwright i równoległość | **BLOCKED** | Brak skonfigurowanego środowiska E2E i serwerowej ekonomii, więc nie da się wiarygodnie wykonać pełnych przepływów kont, płatności/CR ani wyścigów transakcji. |

## 3. Znane ograniczenia i ryzyka

1. Przed publikacją Workera skonfiguruj trzy bindingi rate-limit. W przeciwnym razie wspólne API odczytu, dodawania i usuwania celowo zwróci 503.
2. Wdrożenie zmian aplikacji z GitHub Actions nie wdraża Workera. Trzeba wdrożyć Worker osobno wraz z bindingami; nie testowałem wdrożenia na koncie Cloudflare.
3. Zmień `ADMIN_DELETE_TOKEN` i `GITHUB_TOKEN` po wcześniejszym pokazaniu ich wartości. Trzymaj je w sekcji Secrets Workera. Nie używaj krótkiego hasła jako klucza API.
4. Rate limiting Cloudflare jest przybliżony i liczony osobno dla lokalizacji Cloudflare; przy synchronizacji liczników żądania mogą przekroczyć próg. Nie zastępuje autoryzacji użytkownika ani serwerowej bazy.
5. Brak endpointu SQL oznacza, że SQL injection nie ma obecnie czego atakować; nie oznacza to, że aplikacja ma ochronę SQL dla przyszłej bazy.
6. Główne hasło startowe jest publicznie odzyskiwalne z klienta. Nie używaj go do ochrony prywatnych danych ani jako dowodu tożsamości.
7. Testy lokalne nie sprawdzają praw do znaków/grafik, polityk dostawców ani zachowania aplikacji na wszystkich rozdzielczościach.

## 4. Procedura wdrożenia i odzyskiwania

### Worker

1. W Cloudflare dodaj/odtwórz bindingi `CARD_READ_LIMITER`, `CARD_WRITE_LIMITER` i `CARD_DELETE_LIMITER` zgodnie z `wrangler.toml`; limity to odpowiednio 120, 8 i 5 żądań na minutę.
2. Upewnij się, że namespace ID są unikalne na koncie.
3. Ustaw nowe `GITHUB_TOKEN` i `ADMIN_DELETE_TOKEN` jako sekrety, a nie zwykłe zmienne. Token GitHub powinien mieć minimalny zakres do zapisu wyłącznie w repozytorium aplikacji.
4. Wdróż `github-worker.js` i sprawdź GET galerii, upload, odmowę po przekroczeniu limitu oraz usuwanie błędnym i poprawnym kluczem na testowych danych.
5. Jeśli bindingi albo sekrety nie działają, przywróć poprzednią wersję Workera; API powinno pozostawać niedostępne zamiast przyjmować nieograniczone zapisy.

### Aplikacja i dane lokalne

- Przed większą zmianą pobierz lokalny eksport danych użytkownika, jeśli dany ekran go udostępnia.
- W tej wersji nie istnieje automatyczna procedura disaster recovery dla kont, ekonomii ani zgłoszeń, bo nie ma takiej wspólnej bazy.
- Nie przywracaj `shared-cards.json` bez zgodnego archiwum i obrazów z repozytorium; sprawdź poprawność plików przed przywróceniem.

## 5. Wynik testów

Uruchomiono `node --test tests/*.test.mjs`: **19/19 zaliczonych, 0 błędów**. Testy nie łączą się z GitHub ani Cloudflare i nie dowodzą, że sekrety, bindingi oraz aktywny Worker na koncie są skonfigurowane poprawnie.
