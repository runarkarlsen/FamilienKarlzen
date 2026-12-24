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
  "heroBilder": [],
  "heroVideo": "videos/videoheader1-mxyn7vgt.mp4",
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
      "navn": "VIETNAM",
      "lenke": "",
      "bilde": "images/vietnam/img-5812.jpg",
      "undertittel": "Vietnam",
      "tekst": [
        "Sommerferie 2026 i Vietnam"
      ],
      "bilder": [
        "images/vietnam/img-1388.jpg",
        "images/vietnam/img-5812.jpg",
        "images/vietnam/img-3924.jpg",
        "images/vietnam/img-4023.jpg",
        "images/vietnam/img-4633.jpg",
        "images/vietnam/img-5336.jpg",
        "images/vietnam/img-5674.jpg",
        "images/vietnam/img-5743.jpg",
        "images/vietnam/img-5754.jpg",
        "images/vietnam/pxl-20251230-105508037-raw-01-cover.jpg"
      ],
      "skjult": false
    },
    {
      "navn": "HYTTETUREN",
      "lenke": "",
      "bilde": "",
      "undertittel": "",
      "tekst": [],
      "bilder": [],
      "skjult": false
    },
    {
      "navn": "JULEAFTEN",
      "lenke": "",
      "bilde": "",
      "undertittel": "",
      "tekst": [],
      "bilder": [],
      "skjult": true
    },
    {
      "navn": "FJELLTUREN",
      "lenke": "",
      "bilde": "",
      "undertittel": "",
      "tekst": [],
      "bilder": [],
      "skjult": true
    },
    {
      "navn": "BURSDAGER",
      "lenke": "",
      "bilde": "",
      "undertittel": "",
      "tekst": [],
      "bilder": [],
      "skjult": true
    },
    {
      "navn": "HVERDAGEN",
      "lenke": "",
      "bilde": "",
      "undertittel": "",
      "tekst": [],
      "bilder": [],
      "skjult": false
    }
  ],
  "karusellTittel": [
    "ALBUMET"
  ],
  "karusell": [
    "images/vietnam/img-5812.jpg",
    "images/vietnam/img-5336.jpg",
    "images/vietnam/img-5754.jpg",
    "images/vietnam/img-5743.jpg",
    "images/vietnam/img-5674.jpg",
    "images/vietnam/img-3924.jpg",
    "images/vietnam/img-4023.jpg",
    "images/vietnam/img-1388.jpg",
    "images/vietnam/img-4633.jpg"
  ],
  "omTittel": [
    "Karlsens"
  ],
  "omTekst": [
    "Vi er en ikke så fullt vanlig familie, men vi liker å tro det! \nHer er noen bilder 😘"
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
