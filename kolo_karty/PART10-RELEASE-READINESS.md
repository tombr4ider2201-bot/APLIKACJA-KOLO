# Part 10 — finalizacja marki i gotowość publikacji

Data przeglądu: 2026-12-17

## Wykonane

- Dodano warianty logo Skrzyneczkowo dla ciemnego i jasnego tła, wersję monochromatyczną oraz grafikę SVG do udostępniania. Zasady kolorów i użycia są w `BRAND.md`.
- Dodano metadane strony i odnośnik do ikony aplikacji; opis mówi wprost, że to demonstracja niepowiązana z Valve.
- Ekran launchera zawiera krótkie FAQ o CR i połączeniu ze Steam oraz informację, że jego wspólne hasło jest lokalną bramką UI, a nie systemem kont.
- Samouczek CS Case można pominąć. Zakończenie samouczka jest zapamiętywane lokalnie w tym profilu.
- Dodano limit dziennego wydatku CR demo i licznik dzisiejszego wydatku. Wartość `0` oznacza brak limitu. Jest to wyłącznie lokalne przypomnienie; nie stanowi zabezpieczenia i można je obejść, czyszcząc lub edytując dane.
- Rozszerzono README o rzeczywisty opis architektury, testów, sekretów Workera i ograniczeń wydania.

## Status

| Obszar | Status | Uwagi |
|---|---|---|
| Identyfikacja marki | **COMPLETED** | Przygotowano autorskie warianty SVG i opis zasad. Nie zweryfikowano praw do wszystkich zewnętrznych znaków/grafik CS2. |
| Ikona / favicon | **COMPLETED** | Aplikacja używa własnej ikony SVG. Wydanie Windows ma oddzielny plik ICO; jego instalatora nie zmieniano w tym zadaniu. |
| Strona wejściowa | **NEEDS TESTING** | Ekran launchera zachowuje wejście do aplikacji/CS2 Case, aktualizacje i ustawienia oraz ma FAQ. To nie jest publiczna witryna marketingowa z rejestracją kont. |
| Onboarding | **COMPLETED** | Samouczek ma opcję pominięcia i zapis lokalnego ukończenia. Nie zapisuje postępu na koncie, bo nie ma kont. |
| Rejestracja i sesje | **BLOCKED** | Brak backendu uwierzytelniania, e-maila, sesji, odzyskiwania hasła i usuwania konta. Hasło launchera jest możliwe do odzyskania z klienta. |
| CR i historia operacji | **NEEDS TESTING** | Saldo i dziennik są lokalne i demonstracyjne. Brak atomowości serwera oraz niezmiennego audytu. |
| Odpowiedzialne korzystanie | **NEEDS TESTING** | Dodano lokalny limit wydatku, istnieją ustawienia dźwięku/animacji i informacje o demonstracyjnym charakterze. Limit nie jest odporny na manipulację. |
| Spójność UI | **NEEDS TESTING** | Sprawdzone statyczne skrypty i wybrane przypadki. Brak pełnego audytu każdej zakładki, rozdzielczości i czytnika ekranu. |
| Beta i feedback | **BLOCKED** | Zgłoszenia są lokalne. Brak zaproszeń, panelu feedbacku admina i serwerowych feature flags. |
| Publiczne wdrożenie | **BLOCKED** | Ostatnie commity z Part 8–10 nie zostały wysłane do GitHuba z powodu błędu rozwiązywania `github.com`. Worker Cloudflare także wymaga osobnego wdrożenia i konfiguracji bindingów/secrets. |
| Baza / RLS / backup | **BLOCKED** | Brak Supabase, bazy kont, migracji, RLS i zautomatyzowanego backupu bazy. |
| QA | **NEEDS TESTING** | `node --test tests/*.test.mjs` zalicza testy lokalne, ale brak testów E2E, responsywności, WCAG, wydajności i odtwarzania po awarii. |

## Wyniki weryfikacji

Lokalnie uruchomiono `node --test tests/*.test.mjs`: **23 testy zaliczone, 0 błędów**. Testy obejmują składnię skryptów, wybrane zachowania Workera, materiały marki, onboarding, lokalny limit i etykietowanie danych demo. Nie oznacza to, że środowisko produkcyjne zostało skonfigurowane ani że aplikacja jest gotowa do publicznego wydania.

## Ocena wydania

**Do kontrolowanej demonstracji lokalnej:** gotowe po sprawdzeniu ekranu na docelowym komputerze.  
**Do publicznego uruchomienia jako platforma z kontami, globalną ekonomią lub rankingami:** niegotowe. Wymaga backendu, rzeczywistego auth/RBAC, bazy/migracji, RLS, backupu i odtworzenia, wdrożonego Workera, monitoringu oraz testów E2E i dostępności.

## Wdrożenie

Po odzyskaniu połączenia z GitHub wypchnij commity lokalne na `main`. GitHub Actions wykona testy i zbuduje wydanie aplikacji. Zmiany `github-worker.js` i jego bindingów rate limit wdrażaj osobno do Cloudflare; workflow aplikacji ich nie wdraża. Przed tym krokiem ustaw nowe sekrety Workera i sprawdź unikalność namespace ID.
