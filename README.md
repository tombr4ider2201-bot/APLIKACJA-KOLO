# Oslo Roleplay — aktualizacje przez GitHub

Aktualizacje aplikacji są publikowane jako wydania GitHub Releases. GitHub Actions automatycznie tworzy paczkę po zmianie koła, menu, regulaminu, strony organizacji albo obrazków kart.

- `menu_start.html` zawiera ekran launchera; `kolo_losujace_discord.html` zawiera koło.
- `org_oski.html` i `regulamin_crime.html` są stronami otwieranymi wewnątrz aplikacji.
- Obrazy kart znajdują się w folderze `kolo_karty`.
- Po zmianie tych plików GitHub Actions buduje `content.zip` i publikuje je jako najnowsze wydanie.
- Numer wydania zwiększa się automatycznie. Nie trzeba ręcznie edytować `update-version.json`.
- Launcher pobiera najnowszą paczkę bezpośrednio z GitHub Releases.

Jednorazowo należy uruchomić wersję launchera skonfigurowaną do pobierania aktualizacji z GitHuba. Późniejsze zmiany zawartości koła, menu i zakładek będą trafiały do tego samego launchera przez automatyczną aktualizację. Zmiany samego programu Windows wymagają aktualizacji jego pliku wykonywalnego.
