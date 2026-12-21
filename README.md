# FAMILIENKARLZEN

En statisk nettside: bare vanlige filer, og ingenting som må bygges.
Den passer for GitHub Pages og fungerer på PC, nettbrett og mobil.

## Filene

| Fil / mappe          | Hva den gjør |
|----------------------|--------------|
| `index.html`         | Forsiden (skjelettet). Tekst og bilder fylles inn automatisk. |
| `prosjekt.html`      | Én side per prosjekt: `prosjekt.html?p=sommerferien`. Samme fil for alle prosjektene. |
| `style.css`          | Hele utseendet: farger, fonter, animasjoner og tilpasning til mobil. Nummererte deler. |
| `script.js`          | Får begge sidene til å virke: innhold, bildebytting, karusell, fotoalbum, tekst som glir inn, myk scrolling, meny og innlogging. |
| `vendor/lenis.min.js`| Ferdig bibliotek for myk scrolling ([Lenis](https://lenis.darkroom.engineering), MIT-lisens). Skal ikke endres. |
| `content.js`         | **Alt innholdet**: tekst, bilder og prosjekter. Skrives om når du lagrer fra redigeringssiden. |
| `images/`            | Felles bilder (forsiden, familiealbumet). |
| `images/<prosjekt>/` | Bilder som bare hører til ett prosjekt, f.eks. `images/sommerferien/`. Lages automatisk. |
| `videos/`            | Video til forsiden (lages når du laster opp en). |
| `admin/index.html`   | Redigeringssiden (`familienkarlsen.no/admin/`). |
| `admin/admin.js`     | Logikken i redigeringssiden: skjemaer, opplasting og lagring til GitHub. |
| `admin/admin.css`    | Utseendet på redigeringssiden. |
| `admin/felles.js`    | Kryptering og innlogging. Brukes både av nettsiden og redigeringssiden. |
| `admin/nokkel.json`  | Lages automatisk ved oppsett. Inneholder GitHub-nøkkelen, kryptert. |

Alle filene har detaljerte kommentarer på norsk.

---

## Innlogging og redigering

### Slik virker det
GitHub Pages kan bare vise filer. Det finnes ingen server som kan sjekke passord.
Redigeringssiden lagrer derfor endringer rett i GitHub-repoet ditt med en
**GitHub-nøkkel (token)**. Nøkkelen krypteres med brukernavnet og passordet ditt,
og den krypterte versjonen lagres i `admin/nokkel.json`. Uten riktig brukernavn og
passord kan ingen bruke den.

Etter at du har lagret, bygger GitHub Pages siden på nytt. Endringene vises etter
**ca. 1 minutt**.

### Oppsett (én gang)
1. Last opp alle filene til repoet (se «Publisere» under) og vent til siden er ute.
2. Lag en GitHub-nøkkel: <https://github.com/settings/personal-access-tokens/new>
   - **Repository access:** *Only select repositories* → velg repoet til nettsiden
   - **Permissions → Repository permissions → Contents:** *Read and write*
   - Trykk *Generate token* og kopier nøkkelen (`github_pat_...`).
3. Gå til `https://familienkarlsen.no/admin/#oppsett`.
   Du kommer også dit via menyen: **Logg inn → Sett opp nå**.
4. Fyll inn GitHub-brukernavn, repo-navn, gren (`main`) og nøkkelen.
   Velg deretter brukernavn og passord for nettsiden.
5. Trykk **Lagre oppsett**. Etter ca. 1 minutt virker innloggingen også fra menyen.

### Bruke den
- Åpne menyen (hamburgeren), og trykk **Logg inn** nederst.
- Endre tekst, legg til eller fjern bilder, og flytt på rekkefølgen med pilene.
- **Nye bilder** lastes opp med en gang og gjøres automatisk mindre (maks 2400 px).
- Trykk **Lagre endringer** (eller Ctrl+S). Siden er oppdatert etter ca. 1 minutt.
- Trykk **Logg ut** når du er ferdig. Innloggingen huskes bare til fanen lukkes.

### Sikkerhet – viktig
- `admin/nokkel.json` er offentlig, men den er kryptert. Bruk et **langt passord**,
  gjerne 4–5 ord, for eksempel `blå hytte fire elg`.
- Har du mistet passordet? Lag en ny GitHub-nøkkel og kjør oppsettet på nytt.
  Den gamle nøkkelen kan du slette på GitHub.
- Mistenker du at noen har passordet? Slett nøkkelen på GitHub under
  *Settings → Developer settings → Personal access tokens*. Da slutter den å virke
  med en gang.
- Siden må åpnes med **https://** for at innloggingen skal virke. Slå på
  *Enforce HTTPS* under *Settings → Pages*.

---

## Prosjektsidene
Hvert prosjekt får sin egen side automatisk. Du fyller den ut på redigeringssiden:
**Prosjekter → «Prosjektsiden: undertittel, tekst og fotoalbum»**.
- Øverst vises hovedbildet og albumbildene, som bytter på samme måte som på forsiden.
- Under kommer undertittel, tekst og fotoalbum. Klikk på et bilde for å se det stort.
- Nederst er det en lenke til neste prosjekt.
- Skriver du en adresse i **Ekstern lenke**, går prosjektet dit i stedet for til en egen side.
- Adressen lages av navnet. Endrer du navnet, endres også adressen.

## Mapper for bilder
- Laster du opp bilder fra et prosjekts fotoalbum, havner de i prosjektets egen mappe.
- Under **Alle bilder** velger du mappe i «Last opp til», og bildene vises sortert per mappe.
- **Rydd: flytt prosjektbilder til egne mapper** flytter bilder som bare ett prosjekt bruker.
  Bilder som også brukes på forsiden, i familiealbumet eller av andre prosjekter, blir liggende i `images/`.
  Innholdet lagres før de gamle kopiene slettes, så ingenting blir borte hvis noe går galt.

## Flere funksjoner (alt styres på redigeringssiden)
- **Akkurat nå:** En liten boks med pulserende prikk nederst på forsidebildet. Datoen settes automatisk.
- **Video på forsiden:** Forsiden → Video. MP4, helst under 15 MB (maks 40 MB). Videoen spilles uten lyd i loop.
  Hvis den ikke kan spilles, eller den besøkende sparer data, vises bildene i stedet.
- **Bildetekster:** Skriv i feltet under hvert bilde. Teksten vises i stor visning, sammen med «3 / 10».
- **Effekter** (kan slås av og på):
  - *Svart-hvitt til farge:* bildene i albumene og karusellen får farge når du holder musa over (på PC).
  - *Svart-hvitt på mobil og nettbrett:* bildene får farge når de glir inn midt på skjermen.
  - *Parallakse:* bildene er litt forstørret og forskyves når du scroller.
  - *Båndet reagerer på scrolling:* det røde båndet går fortere når du scroller, og snur når du scroller opp.
- **Laste siden på nytt:** forsiden starter alltid helt fra toppen.
  Laster du en prosjektside på nytt, går du tilbake til forsiden.

## Endre ting for hånd

- **Tekst og bilder:** `content.js`. Øverst i filen står hva hvert felt betyr.
- **Farger:** del 1 øverst i `style.css` (`--aksent` er den røde fargen).
- **Fargene i bunnen:** del 10 i `style.css`.
  - `--fot-fart` styrer farten (høyere tall = roligere).
  - Fargene står i `repeating-linear-gradient`.
- **Font:** `--font-overskrift` i `style.css` og lenken til Google Fonts i `index.html`.
- **Myk scrolling:** `lerp` i del 12 av `script.js` (lavere tall = mykere).
- **Tekst som glir inn:** del 12c i `style.css` (fart og forsinkelser).
- **Parallakse-styrke:** `STYRKE` i del 9b av `script.js`.
- Etter at du har endret `style.css` eller `script.js`, øker du tallet `?v=15` i
  `index.html` og `prosjekt.html` (til `?v=16` osv.). Da henter nettleserne den nye versjonen.

## Teste lokalt
Innlogging og noen funksjoner virker ikke når du dobbeltklikker `index.html`.
Bruk i stedet en liten lokal server, for eksempel *Live Server* i VS Code,
eller kjør dette i mappen:

```
python -m http.server
```

Åpne deretter <http://localhost:8000>.

## Publisere på GitHub Pages
1. Opprett et repo og last opp alle filene og mappene (`admin/` og `images/` også).
2. Gå til *Settings → Pages → Deploy from branch* og velg `main` / `root`.
3. For familienkarlsen.no:
   - Legg en fil `CNAME` med innholdet `familienkarlsen.no` i roten av repoet.
   - Sett opp DNS hos domeneleverandøren.
   - Slå på *Enforce HTTPS*.
