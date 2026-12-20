# FAMILIENKARLZEN

Statisk nettside – ingen bygging nødvendig.

## Endre tekst
Åpne `content.js`. All tekst, e-post, prosjektliste og bildekarusell står der.

## Legge til bilder i karusellen
1. Legg bildefilen i mappen `images/`.
2. Skriv filnavnet i listen `karusell` i `content.js`.

## Bytte font
Endre `--font-overskrift` øverst i `style.css` (og lenken til Google Fonts i `index.html`).

## Publisere på GitHub Pages
1. Opprett repo, last opp alle filene.
2. Settings → Pages → Deploy from branch → `main` / root.
3. For familienkarlsen.no: legg en fil `CNAME` med innholdet `familienkarlsen.no` og sett DNS hos domeneleverandøren.

## Forsidebilder
Bildene som bytter på forsiden ligger i listen `heroBilder` i `content.js`
(legg filene i `images/`, f.eks. `hero1.jpg`). Bruk gjerne brede bilder, minst 1920 px.
