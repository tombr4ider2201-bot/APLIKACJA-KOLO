# Part 12 — audyt AI i funkcji inteligentnych

Data przeglądu: 2026-12-17

## Wdrożone lokalnie

- Dodano ręczny przycisk **Analizuj ekwipunek**. Podsumowanie grupuje zapisane przedmioty według typu i rzadkości, wykrywa duplikaty oraz pokazuje niepełne kolekcje na podstawie lokalnego ekwipunku. Wynik jest deterministyczny, oznaczony jako analiza lokalna/demo i nie korzysta z wymyślonych danych konta. Wartości przedmiotów pozostają demonstracyjne.
- Dodano opcjonalne sugestie skrzynek oparte o historię otwarć zapisaną na tym urządzeniu. Użytkownik może je wyłączyć w ustawieniach. To reguła lokalna, nie AI.
- Dodano stronę **AI i przejrzystość** z jawnym statusem braku modelu/backendu, opisem lokalnie używanych danych, ograniczeń oraz opcji wyłączenia sugestii.
- Ograniczono powielanie identycznych powiadomień w krótkim czasie.
- Zachowano obecny podgląd 2D skinów i oznaczono brak modelu 3D.

## Usługi, modele i koszty

Nie dodano żadnego modelu ani dostawcy AI. Nie ma backendowego endpointu, klucza modelu, tabeli, cache odpowiedzi, limitu kosztów ani monitoringu użycia. Nie umieszczono kluczy w frontendzie. Z tego powodu interfejs nie obiecuje rozmowy z asystentem i nie wysyła danych użytkownika do modelu.

## Funkcje wymagające zewnętrznej konfiguracji

| Funkcja z Part 12 | Status | Powód |
|---|---|---|
| AI Assistant i historia rozmów | ZABLOKOWANE | Potrzebny kontrolowany backend modelu, limity, ochrona prompt injection i retencja rozmów. |
| AI collection builder | ZABLOKOWANE | Brak backendu AI; lokalny katalog może posłużyć jako bezpieczne źródło dopiero po zaprojektowaniu i przetestowaniu usługi. |
| Dashboard z zapisywanymi widokami | CZĘŚCIOWO | Motyw i preferencje są lokalne; nie ma przenoszenia układu między kontami/urządzeniami. |
| AI Support Center / panel pracownika | ZABLOKOWANE | Zgłoszenia są lokalne, brak kont pracowników i serwera zgłoszeń. |
| AI Event Generator | ZABLOKOWANE | Brak ról admina, wspólnej bazy i zatwierdzania publikacji. |
| Wynik skrzynki wybrany przez backend | ZABLOKOWANE | Losowanie jest lokalne; nie można uczciwie opisywać animacji jako wyniku serwerowego. AI nie uczestniczy w losowaniu. |
| Inspector 3D | NIEDOSTĘPNE | Jest podgląd 2D z kontrolą obrotu/zoomu; brak legalnie skonfigurowanych modeli 3D. |
| Smart Search | CZĘŚCIOWO | Działa wyszukiwanie katalogu i lokalnych przedmiotów; nie rozumie swobodnego języka z użyciem modelu. |
| Moderacja AI / Admin Copilot | ZABLOKOWANE | Brak wspólnych zgłoszeń, logów, ról i backendu. Poważne decyzje muszą pozostać pod kontrolą człowieka. |
| Funkcje społecznościowe | ZABLOKOWANE | Profile/ekwipunek nie są wspólne; brak bazy społeczności i narzędzi moderacji. |
| Głos i synteza mowy | NIEWDROŻONE | Mikrofon nie jest uruchamiany; brak świadomej zgody i interfejsu głosowego. |

## Dane i zabezpieczenia

Analizator oraz sugestie czytają dane `localStorage` bieżącego profilu. Dane nie opuszczają urządzenia w ramach tych funkcji. Aplikacja nie ma kont ani zaufanego uwierzytelniania/RBAC, więc nie należy dodawać funkcji administratora ani przesyłać wrażliwych danych do zewnętrznych usług. Losowanie i wirtualna ekonomia nie zostały przekazane AI.

## Testy

Uruchomiono `node --test tests/*.test.mjs`: **27 testów zaliczonych, 0 błędów**. Dodane kontrole obejmują lokalny analizator, wyraźne oznaczenia demo i stronę przejrzystości AI. Nie wykonano testów E2E UI ani testów backendowych, bo backend AI nie istnieje.

## Następny etap

Aby wdrożyć rzeczywisty asystent lub generatory, najpierw potrzebny jest backend z uwierzytelnianiem, kontrolą dostępu, limitem per użytkownik, limitem kosztów, walidacją i audytem. Dopiero wtedy można wybrać dostawcę/model, ustalić retencję oraz testy prywatności i bezpieczeństwa. Sam frontend nie powinien otrzymać klucza API.
