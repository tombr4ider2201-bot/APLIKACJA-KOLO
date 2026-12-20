# Skrzyneczkowo — aktualizacje przez GitHub

Aktualizacje aplikacji są publikowane jako wydania GitHub Releases. GitHub Actions automatycznie tworzy paczkę po zmianie koła, menu, regulaminu, strony organizacji albo obrazków kart.

- `menu_start.html` zawiera ekran launchera; `kolo_losujace_discord.html` zawiera koło.
- `org_oski.html` i `regulamin_crime.html` są stronami otwieranymi wewnątrz aplikacji.
- Obrazy kart znajdują się w folderze `kolo_karty`.
- Po zmianie tych plików GitHub Actions buduje `content.zip` i publikuje je jako najnowsze wydanie.
- Numer wydania zwiększa się automatycznie. Nie trzeba ręcznie edytować `update-version.json`.
- Launcher pobiera najnowszą paczkę bezpośrednio z GitHub Releases.

Jednorazowo należy uruchomić wersję launchera skonfigurowaną do pobierania aktualizacji z GitHuba. Późniejsze zmiany zawartości koła, menu i zakładek będą trafiały do tego samego launchera przez automatyczną aktualizację. Zmiany samego programu Windows wymagają aktualizacji jego pliku wykonywalnego.

## Skrzyneczkowo — stan projektu

`kolo_karty/cs_case.html` jest demonstracją działającą lokalnie w WebView. Profil, CR, ekwipunek, misje, Battle Pass, powiadomienia i zgłoszenia zapisują się w `localStorage` na danym komputerze. Nie ma backendu kont, wspólnego portfela, prawdziwego losowania po stronie serwera ani transferu przedmiotów. CR nie są pieniędzmi i nie można ich wypłacić.

Ekran hasła w launcherze jest lokalną bramką UI, a nie bezpiecznym systemem kont. Nie należy przechowywać w nim prywatnych danych ani używać go jako zabezpieczenia administracyjnego.

## Uruchomienie i testy

- Uruchom `menu_start.html` przez launcher Windows albo otwórz go w przeglądarce do lokalnego podglądu.
- Testy statyczne i wybrane testy Workera uruchom poleceniem `node --test tests/*.test.mjs` (Node.js 22 w GitHub Actions).
- Workflow wydań uruchamia testy przed zbudowaniem paczki aplikacji. Lokalny test nie potwierdza aktywnego wdrożenia na Cloudflare.

## Usługi i sekretne konfiguracje

- `github-worker.js` obsługuje wspólną galerię kart przez GitHub Contents API.
- Worker wymaga sekretów `GITHUB_TOKEN` i `ADMIN_DELETE_TOKEN` oraz limitów `CARD_READ_LIMITER`, `CARD_WRITE_LIMITER`, `CARD_DELETE_LIMITER` z `wrangler.toml`.
- Workflow publikacji aplikacji nie wdraża Workera. Worker trzeba wdrożyć oddzielnie. Klucze trzymaj jako sekrety Cloudflare, nie w kodzie HTML ani w repozytorium.
- Brak Supabase, RLS, bazy danych, migracji kont, serwerowego supportu, prawdziwej analityki i automatycznych backupów bazy. Nie traktuj dokumentacji jako potwierdzenia ich konfiguracji.

## Tożsamość i przejrzystość

Zasady logo i warianty znajdują się w [kolo_karty/BRAND.md](kolo_karty/BRAND.md). Widoki CS2 oznaczają demonstracyjne CR, wartości i zapisy lokalne. Projekt nie jest oficjalnie powiązany z Valve ani Counter-Strike 2.

## Ograniczenia publicznego wydania

Nie oznaczaj aplikacji jako gotowej do publicznego uruchomienia z kontami, rankingiem globalnym lub ekonomią współdzieloną. Przed takim wydaniem wymagane są przynajmniej backend kont i transakcji, polityka prywatności/regulamin zweryfikowane dla dystrybucji, backup i odtwarzanie, testy E2E/dostępności/wydajności oraz potwierdzone wdrożenia usług zewnętrznych. Aktualne audyty: [PART8-PRODUCTION-AUDIT.md](kolo_karty/PART8-PRODUCTION-AUDIT.md), [PART9-LIVE-ECOSYSTEM-AUDIT.md](kolo_karty/PART9-LIVE-ECOSYSTEM-AUDIT.md) i [PART11-COMMUNITY-AUTOMATION-AUDIT.md](kolo_karty/PART11-COMMUNITY-AUTOMATION-AUDIT.md).

Opcjonalne sugestie skrzynek i powiadomienia z `localStorage` korzystają tylko z historii jednego urządzenia. Nie są rankingiem ani społecznością online.

Status funkcji AI i ograniczeń części 12 opisuje [PART12-AI-CAPABILITY-AUDIT.md](kolo_karty/PART12-AI-CAPABILITY-AUDIT.md). Aplikacja nie ma skonfigurowanego modelu AI ani backendu AI.


Branding Skrzyneczkowo i ograniczenia przebudowy interfejsu opisuje [PART13-BRAND-AND-UX-AUDIT.md](kolo_karty/PART13-BRAND-AND-UX-AUDIT.md). Katalog assetów znajduje się w [assets.json](kolo_karty/assets.json).
