# Oslo Roleplay — aktualizacje

Netlify buduje kanał aktualizacji przy każdym wdrożeniu repozytorium.

- `menu_start.html` zawiera ekran launchera; `kolo_losujace_discord.html` zawiera koło.
- Obrazy kart są w folderze `kolo_karty`.
- Skrypt budowania tworzy `public/content.zip` oraz `public/version.json`.
- Po kliknięciu START aplikacja pobiera opublikowane zmiany ekranu launchera, koła i obrazków kart.
- Przy każdej aktualizacji zmień pliki, zwiększ numer w `update-version.json` i opublikuj wdrożenie Netlify. Użytkownik nie musi ponownie instalować aplikacji, by otrzymać te zmiany.

Pierwszą wersję aplikacji trzeba zainstalować. Zmiany w natywnym programie Windows wymagają nowego instalatora; aktualizacje kanału obejmują ekran launchera w HTML, koło i obrazki kart.
