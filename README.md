# Zarobki

Aplikacja PWA do śledzenia zmian, wypłat i urlopu. Działa offline, bez serwera. Dane są zapisywane tylko w urządzeniu.

## Publikacja (GitHub Pages)

1. Utwórz publiczne repozytorium, np. `zarobki`.
2. **Add file → Upload files**: przeciągnij wszystkie pliki z tego folderu (nie sam folder) i zatwierdź przez **Commit changes**.
3. **Settings → Pages → Build and deployment**: Source = *Deploy from a branch*, Branch = `main`, folder `/ (root)`, **Save**.
4. Po chwili aplikacja działa pod adresem `https://TWOJ-LOGIN.github.io/zarobki/`.

**Nie wrzucaj do repozytorium pliku Excel ani kopii zapasowej .json** – repozytorium jest publiczne.

## Instalacja na iPhonie

1. Otwórz adres w Safari → **Udostępnij → Do ekranu początkowego**.
2. Uruchom aplikację **z ikony** i dopiero tam wybierz plik `Zarobki.xlsm` (najpierw zapisz go w aplikacji Pliki). Safari i zainstalowana aplikacja mają osobne dane.
3. **Więcej → Zrób kopię zapasową** i zapisz plik w iCloud.

Wymaga iOS 16.4 lub nowszego.

## Pliki

| Plik | Rola |
|---|---|
| `engine.js` | obliczenia (netto, L4, urlop, statystyki) |
| `xlsx.js` | import skoroszytu |
| `app.js`, `style.css`, `index.html` | ekrany |
| `sw.js` | tryb offline; po każdej zmianie plików podnieś numer `zarobki-17` (i `WER` w `app.js`) |
