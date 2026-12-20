# Audyt Part 9 — ekosystem zawartości na żywo

Data: 2026-12-17  
Zakres: `kolo_karty/cs_case.html`, `kolo_karty/eventy.html`, lokalne dane demo, Worker i workflow publikacji.

## Wynik

W repozytorium istnieją już ekrany demonstracyjne dla skrzynek, misji, dziennych nagród, Battle Pass, giveaway, rankingu lokalnego, powiadomień oraz edytora lokalnych skrzynek i eventów. Nie ma jednak wspólnego backendu użytkowników, bazy zdarzeń ani serwerowego harmonogramu. Z tego powodu nie można uczciwie włączyć globalnych sezonów, rotacji, nagród, uczestników ani analityki jako działających funkcji online.

W Part 9 usunięto z widoku giveaway dopisywaną przykładową liczbę uczestników `+128`. Ekran pokazuje teraz tylko lokalne zgłoszenie bieżącego profilu i informuje o braku danych globalnych.

## Status wymaganych systemów

| System | Status | Stan faktyczny |
|---|---|---|
| Sezony i archiwum sezonów | **NEEDS TESTING** | Battle Pass i poziomy sezonowe są lokalną demonstracją. Brak dat i zmian kontrolowanych przez serwer, archiwum zakończonych sezonów oraz wspólnego rankingu. |
| Licznik końca sezonu | **BLOCKED** | Nie ma zaufanego zegara i API harmonogramu po stronie serwera. Zegar przeglądarki nie może sterować prawdziwymi końcami sezonów. |
| Live eventy | **NEEDS TESTING** | Giveaway i osobny ekran eventów zapisują dane lokalnie. Brak globalnego harmonogramu, statystyk uczestnictwa, serwerowych nagród i historii publikacji. |
| Rotacja skrzynek | **BLOCKED** | Lista skrzynek i pule są statyczne w kliencie; kreator skrzynek zapisuje lokalnie. Brak serwerowego CMS oraz dat dostępności. |
| Daily i weekly content | **NEEDS TESTING** | Nagroda dzienna używa daty komputera. To lokalny demo flow i można go zmienić przez zmianę zegara/danych. Nie ma serwerowego resetu tygodniowego. |
| Community challenges | **BLOCKED** | Brak globalnego postępu, uczestników i atomowego przyznawania nagród. |
| Live drop feed | **COMPLETED** | Widok ogranicza się do historii bieżącego urządzenia i jest oznaczony jako demo. Nie pokazuje fikcyjnych innych graczy jako rzeczywistych dropów. |
| Uczestnicy giveaway | **COMPLETED** | Usunięto sztuczne `+128`; licznik pokazuje jedynie lokalne zgłoszenie. Dane globalne nie są dostępne. |
| Rankingi sezonowe | **NEEDS TESTING** | Dostępny ranking lokalnego profilu, bez globalnych uczestników i historii okresów. |
| Ogłoszenia i CMS | **BLOCKED** | Widok CMS wskazuje brak backendu. Brak publikacji, podglądu online, planowania, autora i dziennika zmian. |
| Sezonowa oprawa | **NEEDS TESTING** | Część skrzynek demonstracyjnych ma kolory/ikony eventowe. Brak konfiguracji motywów przypisanych do aktywnego sezonu. |
| Automatyzacja i harmonogram | **BLOCKED** | Brak zadań cron w produkcyjnym Workerze i brak przechowywania identyfikatorów idempotencji. Nie wykonują się reset misji, rotacje ani publikacje. |
| Analityka | **BLOCKED** | Statystyki są liczone z lokalnych danych demo; brak prawdziwych zdarzeń użytkowników i panelu administratora. |
| Baza danych | **BLOCKED** | W repo nie ma D1 ani innej współdzielonej bazy dla ekosystemu. |
| Testy Part 9 | **NEEDS TESTING** | Test sprawdza oznaczenie danych demo i zapobiega powrotowi sztucznej liczby uczestników. Nie sprawdza harmonogramów, UI end-to-end ani usług produkcyjnych. |

## Co trzeba skonfigurować przed prawdziwym ekosystemem online

1. Wdrożyć Worker z backendem i bazą D1: konta/sesje, treści, zdarzenia uczestnictwa, nagrody i historia administracyjna.
2. Dodać migracje i indeksy, a potem skonfigurować backupy oraz test odtworzenia.
3. Dodać serwerowy scheduler (np. Cloudflare Cron Triggers) oraz trwałe, idempotentne zapisy wykonanych zadań. Nie przyznawać nagrody tylko na podstawie daty z klienta.
4. Zbudować autoryzowany CMS z rolami i historią zmian. Nie dodawać klucza administratora do HTML ani żądań dostępnych każdemu użytkownikowi.
5. Zdecydować o właściwej strefie resetów (UTC albo jawnie wybrana strefa) i utrzymywać ją po stronie serwera.
6. Włączyć monitoring, testy API i E2E po wdrożeniu oraz sprawdzić, że wydania Workera i aplikacji są zgodne.

## Granice obecnej wersji

- CR i przedmioty pozostają demonstracyjne i lokalne; nie są prawdziwymi pieniędzmi ani skinami Steam.
- Wspólny GitHub repozytorium może przechowywać statyczne pliki, ale samo repo nie zapewnia transakcyjnej bazy aktywności, równoczesnych aktualizacji ani poufności kont.
- Zmiany Workera z Part 8 nadal wymagają osobnego wdrożenia Cloudflare; workflow aplikacji nie publikuje Workerów automatycznie.
- Nie uruchomiono prawdziwego sezonu ani harmonogramu w produkcji.

## Testy

Testy lokalne uruchamiaj przez `node --test tests/*.test.mjs`. Zaliczenie testu statycznego nie potwierdza konfiguracji Cloudflare ani zachowania online.
