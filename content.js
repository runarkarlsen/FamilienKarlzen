/* ===== ALT INNHOLD ENDRES HER ===== */

// Bildene dine: images/bilde1.jpg ... images/bilde10.jpg
// Får du flere bilder, endre bare tallet under (antall bilder).
const ANTALL_BILDER = 10;
const bilde = n => `images/bilde${n}.jpg`;                       // bilde(3) = images/bilde3.jpg
const alleBilder = Array.from({length: ANTALL_BILDER}, (_, i) => bilde(i + 1));

const SITE = {
  navn: "FAMILIENKARLZEN",
  epost: "hei@familienkarlsen.no",
  instagram: "https://www.instagram.com/",

  // Forsiden: bildene bytter automatisk hvert 5. sekund.
  heroBilder: [bilde(1), bilde(2), bilde(3), bilde(4)],
  heroTekst: ["FAMILIEN SOM LAGER", "MINNER OG HISTORIER"],     // hver linje = ny linje

  band: "HVA VI GJØR",                                           // rødt bånd som ruller
  prosjekterTittel: ["UTVALGTE", "PROSJEKTER"],
  // Legg til/fjern fritt. "bilde" vises når musepekeren holdes over navnet.
  prosjekter: [
    { navn: "SOMMERFERIEN", lenke: "#", bilde: bilde(5) },
    { navn: "HYTTETUREN",   lenke: "#", bilde: bilde(6) },
    { navn: "JULEAFTEN",    lenke: "#", bilde: bilde(7) },
    { navn: "FJELLTUREN",   lenke: "#", bilde: bilde(8) },
    { navn: "BURSDAGER",    lenke: "#", bilde: bilde(9) },
    { navn: "HVERDAGEN",    lenke: "#", bilde: bilde(10) },
  ],

  // Effekter (true = på, false = av)
  karusellStabel: false,      // bildene i albumet blir liggende, og neste bilde glir opp over det forrige
  heroStaarStille: true,     // forsidebildet blir stående mens resten av siden glir opp over det

  karusellTittel: ["FAMILIE-", "ALBUMET"],
  karusell: alleBilder,                                          // alle bildene, i rekkefølge

  omTittel: ["OM", "OSS"],
  omTekst: ["Skriv din egen tekst om familien her.", "Du kan legge til flere avsnitt ved å legge til flere linjer i denne listen."],

  fotUndertittel: ["FAMILIE", "NETTSTED"],
  kontaktBand: "KONTAKT OSS",
  folgOss: "FØLG OSS",
  personvern: "#"
};
