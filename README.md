# Síkalapokat érő hatások – interaktív tananyag

Élő oldal: https://sikalapokaterohatasok.vercel.app

Egyoldalas, statikus oldal (`index.html`), a forrás a `_src/` mappában (a Vercel nem teszi ki).

- Újraépítés: `cd _src && npm install && python3 build.py` → `../index.html`
- Fejezetek: `_src/src/chapters/NN_*.html`; widgetek: `_src/src/js/ch_*.js`; hős: `hero.js`; stílus: `style.css`
- Videók: `video/h1–h6.html` (önálló lejátszók, `#autoplay`), bélyegképek: `img/thumb/`
- Magyar elválasztás: `vendor/hyphenopoly/`; betűk: `fonts/` (Fraunces, Manrope, DM Mono)
- Teszt: `index.html?all` (minden widget azonnal), `?nohero` (a 3D hős nélkül)


## Videók zenéje

A videók zenéje (2026-11) valódi hangszerek felvett mintáiból készült – zongora, vonósok, akusztikus és elektromos gitár, basszusgitár, fúvósok, akusztikus dob –, ütemre igazítva a képhez; a gép- és effekthangok a korábbi hangkönyvtárból vannak. Hangminták: Salamander Grand Piano (Alexander Holm, CC BY 3.0); tonejs-instruments (nbrosowsky; VSCO2, Karoryfer, Iowa, Freesound – CC BY 3.0); Tone.js dobminták.

## Átnézés és ellenőrzés (`_src/qa/`)

Helyi szerver a repó gyökerében (`python3 -m http.server 8850`), majd:
- `audit.py <url> hu|en [szélességek]` – túlcsordulás, lyukas sor, tiltott sorvég, dobozcím, konzolhiba (az angol oldalon bent maradt magyar szó és tizedesvessző is);
- `verify.py <url>` – a kalkulátorok alapértékeinek független újraszámolása;
- `jump_h.py <url>` – a menügombok ugrása 1440 és 390 px-en; `perf.py`, `perf1.py` – képkockaidő widgetenként;
- `scan.py`, `els.py`, `sections.py`, `sheet.py` – fényképezés; `boxcenter.py`, `boxshots.py` – dobozszöveg középre zárása; `mut_h.py`, `mutsrc.py` – tétlen DOM-mutációk.
- Fordítás karbantartása: `python3 _src/i18n/sync.py snap | miss | prune` (szerkesztés előtt mentés, hiányzók a régi párral, fel nem használt kulcsok törlése).

## Net nélküli használat (2026-12-26)

A gyökérben lévő `sw.js` (az Alapozás-sorozat közös service workere: hálózat az első, a tároló csak net nélkül szolgál ki) és az `offline.json` (az előre elmenthető fájlok listája: tananyag, magyar / angol videók) a `MBalika/BME-Alapozas` repó `_src/pwa/` mappájából való. A service workert és a láblécben látható „Net nélkül is” sávot a közös lábléc (`alapozas-lablec.js`) kezeli – ebben a repóban ehhez más nem kell. Ha új fájl készül vagy fájl szűnik meg (kép, videó, aloldal), a lista frissítése: `python3 <BME-Alapozas>/_src/pwa/offline.py <ennek a repónak a mappája>`. A közös kereső és fogalomtár (bme-alapozas.vercel.app/kereso) adatai ennek az appnak a kész oldalából készülnek: ha a fogalomtár, egy fejezetcím vagy egy horgony változik, ott kell újrafuttatni a `_src/kereso/scrape.mjs`-t és a `build.py`-t.
