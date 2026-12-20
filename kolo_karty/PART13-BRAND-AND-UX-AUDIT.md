# Part 13 — brandingu i UX

## Wykonane

- Zmieniono widoczny branding aplikacji, launchera, wyboru zakładek, regulaminu, eventów, org i topek na **Skrzyneczkowo**. Zmieniono tytuły stron, meta description, Open Graph, nazwę PWA, teksty ekranów startowych i podpisy zestawień.
- Przygotowano autorskie logo na jasne i ciemne tło, wersję monochromatyczną, podgląd udostępniania, ikonę SVG oraz ikonę Windows. Nowe logo nie korzysta z identyfikacji innych platform.
- Dodałem katalog `kolo_karty/assets.json` z identyfikatorami, typami, ścieżkami, źródłem i licencją assetów. Zewnętrzny katalog CS2 ma jawne `licenseReviewRequired`.
- Ujednoliciłem bazowy kierunek wizualny CS Case i launchera: granatowe powierzchnie, morski turkus, złoty detal, mocniejsze focus states, lekkie hover transitions i respektowanie `prefers-reduced-motion`.
- Techniczne klucze `localStorage`, nazwy klas/projektów i ścieżka instalacji zachowują zgodność z poprzednimi kopiami. Stara nazwa ścieżki instalacyjnej nie jest pokazywana w UI. Stare nazwy plików logo usunięto. Stary plik ikony pozostaje jako zgodnościowy alias z nową grafiką, a nazwy plików launcher/instalator zachowują kompatybilność z aktualizatorem.

## Ograniczenia z Part 13

- To repo nie ma prawdziwego backendu kont, wspólnej bazy ani serwerowego losowania. Nie zmieniałem lokalnego losowania demo na fikcyjny wynik backendowy.
- Nie dodano modeli 3D ani Three.js; w katalogu nie ma legalnie potwierdzonych modeli. Pozostaje jawny fallback 2D.
- Nie dodano prawdziwego live drop feed, wspólnych battles, marketplace, użytkowników ani globalnego rankingu. Obecne lokalne widoki nadal są oznaczane jako demo.
- Pełny przebudowany sidebar, bottom navigation, indywidualne artwork wszystkich skrzynek i dźwięki dla każdej rzadkości wymagają osobnego przeglądu UX i kompletu licencjonowanych assetów.
- Stary zewnętrzny Discord vanity URL został zachowany, aby nie zepsuć istniejącego odnośnika do społeczności.

## Weryfikacja

- Sprawdzono publiczne pliki startowe i metadane pod kątem starych nazw. Pozostałe historyczne nazwy dotyczą wyłącznie lokalnej ścieżki instalacji lub wewnętrznych identyfikatorów wymaganych przez istniejące instalacje.
- `node --test tests/*.test.mjs`: **29 testów zaliczonych, 0 błędów**. Zawierają parsowanie skryptów inline, sprawdzenie nowych assetów, metadanych i braku starego brandingu w publicznych stronach. Nie są to testy E2E, wizualne, dostępnościowe ani wydajnościowe.
- Nie potwierdzono publikacji GitHub ani instalacji Windows po zmianie ikony. Plik wykonywalny musi zostać przebudowany przez release workflow, a sieć może uniemożliwić publikację.
