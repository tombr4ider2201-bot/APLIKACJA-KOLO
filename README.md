# Oslo Roleplay — aktualizacje koła

Netlify buduje kanał aktualizacji przy każdym wdrożeniu repozytorium.

- Źródłem koła jest `kolo_losujace_discord.html`.
- Obrazy kart są w folderze `kolo_karty`.
- Skrypt budowania tworzy `public/content.zip` i `public/version.json`.
- Launcher pobiera nowszy plik koła i obrazki kart przy kolejnym starcie.
- Przy każdej zmianie zwiększ numer w `update-version.json`, np. z `1.0.1` na `1.0.2`, i zatwierdź zmianę razem z aktualizowanym HTML lub obrazkami.

Obraz animowanego tła pozostaje w instalatorze; aktualizacje kanału obejmują stronę koła i obrazki kart.
