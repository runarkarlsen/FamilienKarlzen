/* =====================================================================
   CONTENT.JS – ALT INNHOLDET PÅ NETTSIDEN
   ---------------------------------------------------------------------
   Den enkleste måten å endre innhold på er å trykke "Logg inn" nederst
   i menyen på nettsiden. Da skrives denne filen om automatisk.

   Vil du heller endre for hånd, er det disse feltene som gjelder:

   navn             Navnet på siden (logoen, fanen i nettleseren, bunnen)
   epost            E-postadressen i bunnen og på "Kontakt oss"
   instagram        Lenken bak "Følg oss"
   heroBilder       Bildene som bytter på forsiden (hvert 5. sekund)
   heroVideo        Valgfri video på forsiden, f.eks. "videos/film.mp4"
                    (tom = bare bilder)
   akkuratNa        «Akkurat nå»-boksen: vis (true/false), tekst og
                    oppdatert (dato, settes automatisk)
   heroTekst        Teksten nederst på forsiden. Hver linje = ny linje
   band             Teksten i det røde, rullende båndet
   prosjekterTittel Overskriften over prosjektlisten (to linjer)
   antallPaForsiden Hvor mange prosjekter som vises på forsiden (0 = alle).
                    Resten vises på siden «Alle prosjekter».
   prosjekter       Listen med prosjekter. Hvert prosjekt har:
                      navn        navnet i listen
                      bilde       hovedbildet (vises ved hover og øverst
                                  på prosjektsiden)
                      lenke       tom = egen prosjektside (prosjekt.html),
                                  eller en adresse til en annen nettside
                      undertittel f.eks. "Sommeren 2025"
                      tekst       avsnittene på prosjektsiden
                      bilder      fotoalbumet på prosjektsiden
                      skjult      true = arkivert (vises ikke på nettsiden)
   karusellTittel   Overskriften over bildekarusellen
   karusell         Bildene i karusellen, i rekkefølge
   omTittel         Overskriften "Om oss"
   omTekst          Avsnittene i "Om oss". Ett element = ett avsnitt
   fotUndertittel   Den røde teksten i bunnen
   kontaktBand      Teksten i den hvite, rullende boksen i bunnen
   folgOss          Teksten på lenken til Instagram
   personvern       Lenken bak "Personvern"
   bildetekster     Tekst som vises under bildene i stor visning:
                    { "images/bilde1.jpg": "Hytta, påsken 2025" }
   innstillinger    Effekter (true = på, false = av):
                      svartHvitt  bilder svart-hvitt → farge ved hover
                      svartHvittMobil  samme på mobil: farge midt på skjermen
                      parallakse  bilder forskyves når du scroller
                      bandScroll  båndet reagerer på scrolling

   Bilder ligger i mappen images/ og skrives som "images/filnavn.jpg".
   Husk: tekst står i "anførselstegn", og det skal være komma mellom
   hvert element i en liste [ ... ].
   ===================================================================== */
const SITE = {
  "antallPaForsiden": 0,
  "navn": "FAMILIENKARLSEN",
  "epost": "hei@familienkarlsen.no",
  "instagram": "https://www.instagram.com/",
  "heroBilder": [
    "images/1000059180.jpg",
    "images/bilde3.jpg"
  ],
  "heroVideo": "videos/videoheader2-mxyh04vr.mp4",
  "heroTekst": [
    "FAMILIEN SOM LAGER",
    "MINNER OG HISTORIER"
  ],
  "band": "HVA VI GJØR",
  "akkuratNa": {
    "vis": false,
    "tekst": "",
    "oppdatert": ""
  },
  "prosjekterTittel": [
    "UTVALGTE",
    "PROSJEKTER"
  ],
  "prosjekter": [
    {
      "navn": "SOMMERFERIEN",
      "lenke": "",
      "bilde": "images/bilde5.jpg",
      "undertittel": "Vietnam",
      "tekst": [
        "Tekst på prosjektsiden"
      ],
      "bilder": [
        "images/bilde3.jpg",
        "images/bilde5.jpg"
      ],
      "skjult": false
    },
    {
      "navn": "HYTTETUREN",
      "lenke": "",
      "bilde": "images/bilde6.jpg",
      "undertittel": "",
      "tekst": [],
      "bilder": [],
      "skjult": false
    },
    {
      "navn": "JULEAFTEN",
      "lenke": "",
      "bilde": "images/bilde7.jpg",
      "undertittel": "",
      "tekst": [],
      "bilder": [],
      "skjult": false
    },
    {
      "navn": "FJELLTUREN",
      "lenke": "",
      "bilde": "images/bilde8.jpg",
      "undertittel": "",
      "tekst": [],
      "bilder": [],
      "skjult": false
    },
    {
      "navn": "BURSDAGER",
      "lenke": "",
      "bilde": "images/bilde9.jpg",
      "undertittel": "",
      "tekst": [],
      "bilder": [],
      "skjult": false
    },
    {
      "navn": "HVERDAGEN",
      "lenke": "",
      "bilde": "images/bilde10.jpg",
      "undertittel": "",
      "tekst": [],
      "bilder": [],
      "skjult": false
    }
  ],
  "karusellTittel": [
    "FAMILIE-",
    "ALBUMET"
  ],
  "karusell": [
    "images/bilde1.jpg",
    "images/bilde3.jpg",
    "images/bilde4.jpg",
    "images/bilde2.jpg",
    "images/bilde5.jpg",
    "images/bilde6.jpg",
    "images/bilde7.jpg",
    "images/bilde8.jpg",
    "images/bilde9.jpg",
    "images/bilde10.jpg",
    "images/1000059180.jpg"
  ],
  "omTittel": [
    "OM",
    "OSS"
  ],
  "omTekst": [
    "Skriv din egen tekst om familien her.",
    "Du kan legge til flere avsnitt ved å legge til flere linjer i denne listen."
  ],
  "fotUndertittel": [
    "FAMILIE",
    "NETTSTED"
  ],
  "kontaktBand": "KONTAKT OSS",
  "folgOss": "FØLG OSS",
  "personvern": "#",
  "bildetekster": {},
  "innstillinger": {
    "svartHvitt": true,
    "svartHvittMobil": true,
    "parallakse": true,
    "bandScroll": true
  }
};
