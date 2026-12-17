# Oslo Roleplay — aktualizacje koła

Netlify buduje publiczny kanał aktualizacji przy każdym wdrożeniu repozytorium.

- Źródłem koła jest `kolo_losujace_discord.html`.
- Skrypt budowania tworzy `public/content.zip` i `public/version.json`.
- Launcher pobiera tę paczkę przy starcie, jeśli wersja w `update-version.json` jest nowsza niż lokalna.
- Przy każdej zmianie koła zwiększ numer w `update-version.json`, np. z `1.0.1` na `1.0.2`, i zatwierdź zmianę razem z plikiem HTML.

Pliki tła i kart pozostają w instalacji programu; kanał automatycznie aktualizuje główny plik koła.
