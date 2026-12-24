/* =====================================================================
   SCRIPT.JS – får nettsiden til å fungere
   ---------------------------------------------------------------------
   Samme fil brukes på tre sider:
     - forsiden          (index.html,     <body data-side="forside">)
     - prosjektsidene    (prosjekt.html,  <body data-side="prosjekt">)
     - alle prosjekter   (prosjekter.html, <body data-side="alle">)
   Hver del sjekker selv om den hører hjemme på siden som er åpen.

   Innholdet kommer fra content.js (objektet SITE).

   Delene i filen:
    1. Hjelpefunksjoner
    2. Hvilken side er dette?
    3. Felles tekst (logo, bånd, bunnen)
    4. Innhold på forsiden
    5. Innhold på prosjektsiden
    6. Store bilder som bytter (øverst på siden)
    7. Prosjektlister og bildet som følger musa
    8. Lysboks (bilde i stor størrelse, med bildetekst)
    9. Bildekarusell (forsiden) og fotoalbum (prosjektsiden)
    9b. Bilder som lever: parallakse når du scroller
    9c. Båndet som reagerer på scrolling
   10. Tekst som glir inn når du scroller
   11. Logoen som krymper når man scroller
   12. Myk scrolling (Lenis)
   13. Hamburgermenyen, Hjem-knappen og tastatur
   14. Den røde prikken og kontaktsirkelen
   15. Innlogging
   16. Når siden er ferdig lastet
   ===================================================================== */


/* ---------------------------------------------------------------------
   1. HJELPEFUNKSJONER
   --------------------------------------------------------------------- */

// $("id") er en kortversjon av document.getElementById("id")
const $ = id => document.getElementById(id);

// Sikrer at noe alltid er en liste, også om feltet mangler i content.js
const liste = v => Array.isArray(v) ? v : (v ? [v] : []);

// Lager et element med en CSS-klasse og (valgfritt) tekst
function lag(tag, klasse, tekst) {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  if (tekst !== undefined) e.textContent = tekst;
  return e;
}

// Setter inn tekstlinjer med linjeskift mellom (uten animasjon).
// textContent brukes, så tekst aldri kan tolkes som kode.
const linjer = (el, arr) => {
  el.innerHTML = "";
  liste(arr).forEach((t, i) => {
    if (i) el.append(document.createElement("br"));
    el.append(t);
  });
};

// Gjentar en tekst n ganger med " • " imellom (brukes i rullende bånd)
const rep = (t, n) => (t + " • ").repeat(n);

// Gjør et prosjektnavn om til en trygg adresse-del:
// "Sommerferien på Sørlandet" → "sommerferien-pa-sorlandet"
const lagSlug = t => (t || "").toLowerCase()
  .replace(/æ/g, "ae").replace(/ø/g, "o").replace(/å/g, "a")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

// Hvor skal et prosjekt lenke? Tom lenke eller "#" = egen prosjektside.
// Står det en vanlig adresse (https://…), brukes den i stedet.
const prosjektLenke = p =>
  (!p.lenke || p.lenke === "#") ? "prosjekt.html?p=" + encodeURIComponent(lagSlug(p.navn)) : p.lenke;

// Skal vi spare på bevegelse? (innstilling i operativsystemet)
const ROLIG = matchMedia("(prefers-reduced-motion: reduce)").matches;


/* ---------------------------------------------------------------------
   2. HVILKEN SIDE ER DETTE?
   --------------------------------------------------------------------- */
const SIDE = document.body.dataset.side || "forside";
// Arkiverte prosjekter (skjult: true) finnes bare på redigeringssiden
const PROSJEKTER = liste(SITE.prosjekter).filter(p => !p.skjult);
// Hvor mange prosjekter som vises på forsiden (0 eller tomt = alle)
const ANTALL_FORSIDE = parseInt(SITE.antallPaForsiden, 10) || 0;

// På prosjektsiden: finn prosjektet fra adressen (?p=sommerferien)
let prosjekt = null, prosjektNr = -1;
if (SIDE === "prosjekt") {
  const onsket = new URLSearchParams(location.search).get("p") || "";
  prosjektNr = PROSJEKTER.findIndex(p => lagSlug(p.navn) === onsket);
  prosjekt = PROSJEKTER[prosjektNr] || null;
}


/* ---------------------------------------------------------------------
   3. FELLES TEKST OG INNSTILLINGER (begge sider)
   --------------------------------------------------------------------- */

// Effekter som kan slås av og på på redigeringssiden (under «Effekter»).
// Mangler innstillingen i content.js, er effekten på.
const INN = Object.assign({ svartHvitt: true, svartHvittMobil: true, parallakse: true, bandScroll: true }, SITE.innstillinger || {});
document.body.classList.toggle("svart-hvitt", !!INN.svartHvitt);           // bilder i svart-hvitt til du holder over (PC)
// Mobil/nettbrett (ingen mus): svart-hvitt til bildet er midt på skjermen
const BERORING = matchMedia("(hover: none)").matches;
document.body.classList.toggle("svart-hvitt-mobil", BERORING && !!INN.svartHvittMobil);
document.body.classList.toggle("parallakse", !!INN.parallakse && !ROLIG);  // bilder som forskyves når du scroller

// Bildetekster: { "images/bilde1.jpg": "Hytta, påsken 2025", … }
const TEKSTER = SITE.bildetekster || {};

document.title = prosjekt ? prosjekt.navn + " – " + SITE.navn : SITE.navn;

$("logo").textContent = SITE.navn;
$("loaderLogo").textContent = SITE.navn;
$("fotLogo").textContent = SITE.navn;
$("kopiNavn").textContent = SITE.navn;
$("aar").textContent = new Date().getFullYear();     // årstallet oppdateres automatisk

// Lenker i bunnen
$("insta").href = SITE.instagram || "#";
$("insta").textContent = SITE.folgOss;
$("personvern").href = SITE.personvern || "#";
$("epost").href = "mailto:" + SITE.epost;
$("epost").textContent = SITE.epost;
$("kontaktboks").href = "mailto:" + SITE.epost;

// Rullende tekster. Teksten står to ganger, så løkken blir sømløs (style.css del 6).
// På prosjektsiden viser båndet prosjektnavnet.
const bandTekst = prosjekt ? prosjekt.navn : (SIDE === "alle" ? "ALLE PROSJEKTER" : SITE.band);
$("band").textContent = rep(bandTekst, 10) + rep(bandTekst, 10);
$("kontaktBand").textContent = rep(SITE.kontaktBand, 8);
$("sirkelTekst").textContent = (SITE.kontaktBand + " • ").repeat(2);


/* ---------------------------------------------------------------------
   4. INNHOLD PÅ FORSIDEN
   Overskriftene settes med settTittel() (se del 10), slik at bokstavene
   kan gli inn én etter én.
   --------------------------------------------------------------------- */
let storeBilder = [];          // bildene som bytter øverst på siden
let heroLinjer = [];           // teksten nederst på det store bildet

if (SIDE === "forside") {
  storeBilder = liste(SITE.heroBilder);
  heroLinjer = liste(SITE.heroTekst);
  settTittel($("prosjekterTittel"), SITE.prosjekterTittel);
  settTittel($("karusellTittel"), SITE.karusellTittel);
  settTittel($("omTittel"), SITE.omTittel);

  // Hvert element i omTekst blir et eget avsnitt som glir inn
  liste(SITE.omTekst).forEach((t, i) => {
    const p = lag("p", "avslor-fade", t);
    p.style.setProperty("--i", i);
    $("omTekst").append(p);
  });

  // «Akkurat nå»-boksen på det store bildet (slås på/av på redigeringssiden)
  const na = SITE.akkuratNa || {};
  if (na.vis && na.tekst) {
    $("akkuratTekst").textContent = na.tekst;
    if (na.oppdatert) {
      // Viser datoen teksten sist ble endret, f.eks. "21. des."
      const d = new Date(na.oppdatert);
      if (!isNaN(d)) $("akkuratDato").textContent = d.toLocaleDateString("nb-NO", { day: "numeric", month: "short" });
    }
    $("akkuratNa").hidden = false;
  }
}


/* ---------------------------------------------------------------------
   5. INNHOLD PÅ PROSJEKTSIDEN
   Store bilder øverst = prosjektets hovedbilde + albumbildene.
   Under: undertittel, tekst, fotoalbum og lenke til neste prosjekt.
   --------------------------------------------------------------------- */
if (SIDE === "prosjekt") {
  if (!prosjekt) {
    // Fant ikke prosjektet (feil adresse, eller navnet er endret)
    settTittel($("prosjektNavn"), ["FANT IKKE", "PROSJEKTET"]);
    $("prosjektTekst").append(lag("p", "", "Prosjektet finnes ikke lenger, eller har fått nytt navn."));
    $("albumSeksjon").hidden = true;
    $("nesteSeksjon").hidden = true;
  } else {
    // Hovedbildet først, deretter albumbildene (uten duplikater), maks 6 på toppen
    storeBilder = [...new Set([prosjekt.bilde, ...liste(prosjekt.bilder)].filter(Boolean))].slice(0, 6);

    // Navnet stort nederst på bildet, undertittelen under
    settTittel($("prosjektNavn"), [prosjekt.navn]);
    heroLinjer = [prosjekt.undertittel].filter(Boolean);

    // Ingen tekst → ingen tekstseksjon (da kommer albumet rett under bildet)
    if (!liste(prosjekt.tekst).length) $("tekstSeksjon").hidden = true;

    // Teksten: ett avsnitt per element
    liste(prosjekt.tekst).forEach((t, i) => {
      const p = lag("p", "avslor-fade", t);
      p.style.setProperty("--i", i);
      $("prosjektTekst").append(p);
    });

    // Fotoalbumet vises bare hvis det finnes bilder
    if (!liste(prosjekt.bilder).length) $("albumSeksjon").hidden = true;

    // Neste prosjekt (etter det siste kommer det første igjen)
    if (PROSJEKTER.length > 1) {
      const neste = PROSJEKTER[(prosjektNr + 1) % PROSJEKTER.length];
      const nesteNr = (prosjektNr + 1) % PROSJEKTER.length;
      lagProsjektliste($("nesteListe"), [neste], nesteNr);
    } else {
      $("nesteSeksjon").hidden = true;
    }
  }
}

// Den røde teksten i bunnen glir også inn (begge sider)
settTittel($("fotUnder"), SITE.fotUndertittel);

// Teksten nederst på det store bildet (glir inn ord for ord)
if ($("heroTekst")) settTittel($("heroTekst"), heroLinjer, { bokstaver: false });

// Siden «Alle prosjekter» (prosjekter.html)
if (SIDE === "alle") {
  settTittel($("alleTittel"), ["ALLE", "PROSJEKTER"]);
}


/* ---------------------------------------------------------------------
   6. STORE BILDER SOM BYTTER (øverst på begge sider)
   Alle bildene legges oppå hverandre. Hvert 5. sekund flyttes klassen
   "synlig" til neste bilde, og CSS tar seg av den myke overgangen.
   --------------------------------------------------------------------- */
const hb = $("heroBilder") || lag("div");     // «Alle prosjekter» har ikke store bilder
storeBilder.forEach(s => {
  const i = new Image();
  i.src = s; i.alt = "";
  i.onerror = () => i.remove();         // bilder som ikke finnes fjernes
  hb.append(i);
});
let h = 0;
const bytt = () => {
  const a = hb.children;
  if (!a.length) return;
  [...a].forEach(x => x.classList.remove("synlig"));
  a[h % a.length].classList.add("synlig");   // % = start på nytt etter siste bilde
  h++;
};
bytt();
setInterval(bytt, 5000);                     // 5000 ms = 5 sekunder

// Video på forsiden (valgfritt). Spilles uten lyd i loop over bildene.
// Brukes ikke hvis besøkende har slått av animasjoner eller sparer data;
// da vises bildene i stedet. Feiler videoen, vises også bildene.
const video = $("heroVideo");
const sparData = navigator.connection && navigator.connection.saveData;
if (video && SITE.heroVideo && !ROLIG && !sparData) {
  video.src = SITE.heroVideo;
  if (storeBilder[0]) video.poster = storeBilder[0];     // vises mens videoen laster
  video.hidden = false;
  video.addEventListener("error", () => { video.remove(); });
  const p = video.play();                                // noen nettlesere må "dyttes" i gang
  if (p && p.catch) p.catch(() => {});
}


/* ---------------------------------------------------------------------
   7. PROSJEKTLISTER OG BILDET SOM FØLGER MUSA
   Når musa holdes over et prosjektnavn vises bildet oppe til høyre for
   pekeren. Tre ekstra kopier henger etter med ulik fart.
   (Skjules på mobil/nettbrett i style.css, siden det ikke finnes mus der.)
   --------------------------------------------------------------------- */
const fh = $("forhandsvisning"),
      hoved = fh.querySelector(".hoved"),
      lagene = [hoved, fh.querySelector(".sp1"), fh.querySelector(".sp2"), fh.querySelector(".sp3")],
      fart = [.28, .17, .11, .07];               // lavere tall = henger mer etter
const pos = lagene.map(() => ({ x: 0, y: 0 }));  // nåværende posisjon for hvert lag
let cx = 0, cy = 0, vis = false;                 // musas posisjon og om bildet vises
const OFFSET_X = 22, OFFSET_Y = 20;              // avstand fra pekeren

addEventListener("mousemove", e => { cx = e.clientX; cy = e.clientY; });

// Hvor bildet skal være: litt til høyre og over pekeren
function maal() { return { x: cx + OFFSET_X, y: cy - hoved.offsetHeight - OFFSET_Y }; }

function visBilde(src, e) {
  cx = e.clientX; cy = e.clientY;
  hoved.src = src;
  lagene.slice(1).forEach(l => l.style.backgroundImage = "url('" + src + "')");
  const m = maal();
  // Kopiene starter litt unna og "trekkes inn" mot hovedbildet
  pos.forEach((p, i) => { p.x = m.x + i * 70; p.y = m.y + i * 55; });
  fh.classList.add("synlig");
  vis = true;
}
function skjulBilde() { fh.classList.remove("synlig"); vis = false; }

// Animasjonsløkke: kjører ca. 60 ganger i sekundet.
// Hvert lag flytter seg en brøkdel av avstanden mot laget foran seg.
(function f() {
  if (vis) {
    const m = maal();
    pos.forEach((p, i) => {
      const t = i ? pos[i - 1] : m;
      p.x += (t.x - p.x) * fart[i];
      p.y += (t.y - p.y) * fart[i];
      lagene[i].style.transform = "translate(" + p.x + "px," + p.y + "px)";
    });
  }
  requestAnimationFrame(f);
})();
// Skjul bildet når man scroller (ellers kan det bli hengende igjen)
addEventListener("scroll", () => { if (vis) skjulBilde(); }, { passive: true });

// Lager prosjektlisten. Hvert prosjekt får TO utgaver i samme <li>:
//  1) PC: stort navn som blir kontur ved hover, med bildet som følger musa
//  2) Mobil/nettbrett: et stort bildekort med nummer, navn, undertittel og pil
// CSS viser bare den utgaven som passer skjermen (style.css del 8 og 8b).
// startNr = hvilket nummer det første prosjektet skal få (01, 02 …)
function lagProsjektliste(ul, prosjekter, startNr = 0) {
  prosjekter.forEach((p, i) => {
    const li = lag("li");
    const lenke = prosjektLenke(p);
    const ekstern = /^https?:/.test(lenke) && !lenke.startsWith(location.origin);

    // 1) PC-utgaven
    const a = lag("a", "avslor-linje", p.navn);
    a.href = lenke;
    if (ekstern) { a.target = "_blank"; a.rel = "noopener"; }
    a.dataset.text = p.navn;                 // brukes av CSS (::before/::after) til konturen
    a.style.setProperty("--i", i);           // rekkefølge for animasjonen
    if (p.bilde) {
      a.addEventListener("mouseenter", e => visBilde(p.bilde, e));
      a.addEventListener("mouseleave", skjulBilde);
    }

    // 2) Mobil-utgaven: bildekort
    const kort = lag("a", "prosjektkort avslor-fade");
    kort.href = lenke;
    if (ekstern) { kort.target = "_blank"; kort.rel = "noopener"; }
    kort.style.setProperty("--i", i % 2);
    if (p.bilde) {
      const bilde = new Image();
      bilde.src = p.bilde; bilde.alt = ""; bilde.loading = "lazy";
      bilde.onerror = () => bilde.remove();  // uten bilde vises en fargebakgrunn i stedet
      kort.append(bilde);
    }
    const nr = String(startNr + i + 1).padStart(2, "0");      // 1 → "01"
    const innhold = lag("span", "kort-innhold");
    const tekster = lag("span", "kort-tekster");
    tekster.append(lag("span", "kort-navn", p.navn));
    if (p.undertittel) tekster.append(lag("span", "kort-under", p.undertittel));
    const pil = lag("span", "kort-pil", ekstern ? "↗" : "→");
    pil.setAttribute("aria-hidden", "true");
    innhold.append(tekster, pil);
    kort.append(lag("span", "kort-nr", nr), innhold);

    li.append(a, kort);
    ul.append(li);
  });
}

// Forsiden: bare de første prosjektene (antallet velges på redigeringssiden)
if (SIDE === "forside") {
  const viste = ANTALL_FORSIDE ? PROSJEKTER.slice(0, ANTALL_FORSIDE) : PROSJEKTER;
  lagProsjektliste($("prosjektListe"), viste);
  // Er det flere prosjekter enn de som vises, kommer en lenke til resten
  if (viste.length < PROSJEKTER.length) {
    const seAlle = lag("a", "se-alle avslor-fade");
    seAlle.href = "prosjekter.html";
    seAlle.append(lag("span", "", "Se alle prosjekter"), lag("span", "se-alle-antall", String(PROSJEKTER.length)), lag("span", "se-alle-pil", "→"));
    $("prosjektListe").after(seAlle);
  }
}
// «Alle prosjekter»-siden: hele listen
if (SIDE === "alle") lagProsjektliste($("alleListe"), PROSJEKTER);


/* ---------------------------------------------------------------------
   8. LYSBOKS (bilde i stor størrelse)
   apne(bilder, n) åpner bilde nr. n fra en liste med bilder.
   --------------------------------------------------------------------- */
const lys = $("lysboks"), lysBilde = $("lysBilde");
let lysListe = [], naa = 0;          // bildene i lysboksen og hvilket som vises

// Viser bildet nr. naa, med bildetekst og teller ("3 / 10")
function visLysBilde() {
  const src = lysListe[naa], tekst = TEKSTER[src] || "";
  lysBilde.src = src;
  lysBilde.alt = tekst;
  $("lysTekst").textContent = tekst;
  $("lysTekst").hidden = !tekst;                          // ingen tekst → ingen boks
  $("lysTeller").textContent = (naa + 1) + " / " + lysListe.length;
}

function apne(bilder, n) {
  lysListe = bilder; naa = n;
  visLysBilde();
  lys.hidden = false;
  document.body.classList.add("lys-apen");
  stoppScroll(true);
  lys.querySelector(".lukk").focus();
}
function lukk() {
  if (lys.hidden) return;
  lys.hidden = true;
  document.body.classList.remove("lys-apen");
  stoppScroll(false);
}
function bla(d) {
  if (!lysListe.length) return;
  naa = (naa + d + lysListe.length) % lysListe.length;
  visLysBilde();
}

// Ett klikk-lytter for hele lysboksen: finner ut hva som ble klikket
lys.addEventListener("click", e => {
  if (e.target === lys || e.target.classList.contains("lukk")) lukk();
  else if (e.target.classList.contains("forrige")) bla(-1);
  else if (e.target.classList.contains("neste")) bla(1);
});

// Sveip til siden på mobil for å bla
let sveipStart = null;
lys.addEventListener("touchstart", e => { sveipStart = e.touches[0].clientX; }, { passive: true });
lys.addEventListener("touchend", e => {
  if (sveipStart === null) return;
  const dx = e.changedTouches[0].clientX - sveipStart;
  if (Math.abs(dx) > 50) bla(dx < 0 ? 1 : -1);
  sveipStart = null;
});


/* ---------------------------------------------------------------------
   9. BILDEKARUSELL (forsiden) OG FOTOALBUM (prosjektsiden)
   --------------------------------------------------------------------- */

// Karusellen: bildene på rad to ganger etter hverandre. Raden flyttes
// -50 % i en evig løkke (se style.css). Klikk åpner bildet stort.
const karBilder = SIDE === "forside" ? liste(SITE.karusell) : [];
if (karBilder.length) {
  const antall = karBilder.length;
  const spor = lag("div", "kar-spor");
  // Hvor mange ganger bildene må gjentas for å fylle skjermen
  const bildebredde = Math.min(innerWidth * (innerWidth < 700 ? .52 : .62), 380) + 16;   // samme bredde som i style.css
  const gjenta = Math.max(1, Math.ceil(innerWidth * 1.2 / (antall * bildebredde)));

  // klon=true → kopien skjules for skjermlesere og tastatur
  const lagSett = klon => {
    for (let r = 0; r < gjenta; r++) karBilder.forEach((src, n) => {
      const f = lag("figure"), k = lag("button"), i = new Image();
      k.type = "button";
      k.setAttribute("aria-label", "Åpne bilde " + (n + 1) + " stort");
      if (klon) { f.setAttribute("aria-hidden", "true"); k.tabIndex = -1; }
      i.src = src; i.alt = TEKSTER[src] || ""; i.loading = "lazy";  // lazy = lastes først når det trengs
      i.onerror = () => i.remove();
      k.onclick = () => apne(karBilder, n);
      k.append(i); f.append(k); spor.append(f);
    });
  };
  lagSett(false);
  lagSett(true);
  // Farten avhenger av antall bilder, så hvert bilde ruller like fort
  spor.style.setProperty("--tid", Math.max(30, antall * gjenta * 7) + "s");   // lavere tall = raskere
  $("karusell").append(spor);
  $("karusell").classList.add("avslor-fade");
}

// Fotoalbumet: bildene i kolonner (som en murvegg). Klikk åpner stort.
if (prosjekt) {
  const album = liste(prosjekt.bilder);
  album.forEach((src, n) => {
    const f = lag("figure", "avslor-fade"), k = lag("button"), i = new Image();
    k.type = "button";
    k.setAttribute("aria-label", "Åpne bilde " + (n + 1) + " stort");
    i.src = src; i.alt = TEKSTER[src] || ""; i.loading = "lazy";
    i.onerror = () => f.remove();
    f.style.setProperty("--i", n % 3);         // små forsinkelser så de ikke kommer helt samtidig
    k.onclick = () => apne(album, n);
    k.append(i); f.append(k);
    $("album").append(f);
  });
}


/* ---------------------------------------------------------------------
   9b. BILDER SOM LEVER: PARALLAKSE
   Bildene i albumet og karusellen er litt forstørret (se style.css) og
   forskyves opp og ned når du scroller, så de ser ut til å ligge
   "bak" rammen. Svart-hvitt → farge styres helt av CSS.
   Bare bilder som er synlige regnes på, så det går raskt.
   --------------------------------------------------------------------- */
if (document.body.classList.contains("parallakse") && "IntersectionObserver" in window) {
  const synlige = new Set();
  const vakt = new IntersectionObserver(el => el.forEach(o =>
    o.isIntersecting ? synlige.add(o.target) : synlige.delete(o.target)));
  document.querySelectorAll(".album figure, .spor-karusell figure").forEach(f => vakt.observe(f));

  const STYRKE = 7;   // hvor mye bildene forskyves (% av høyden). Høyere = kraftigere
  (function parallakse() {
    const h = innerHeight;
    synlige.forEach(f => {
      const r = f.getBoundingClientRect();
      // -1 når bildet er nederst på skjermen, 0 i midten, 1 øverst
      const p = (r.top + r.height / 2 - h / 2) / (h / 2 + r.height / 2);
      const img = f.querySelector("img");
      if (img) img.style.setProperty("--py", (-p * STYRKE).toFixed(2) + "%");
    });
    requestAnimationFrame(parallakse);
  })();
}


/* ---------------------------------------------------------------------
   9b2. SVART-HVITT PÅ MOBIL
   På telefon og nettbrett kan man ikke "holde over" et bilde. I stedet
   får bildet farge når det er midt på skjermen (klassen "i-fokus"),
   og blir svart-hvitt igjen når det glir ut. CSS gjør overgangen myk.
   --------------------------------------------------------------------- */
// Prosjektkortene "våkner" også når de er midt på skjermen (bildet zoomer
// litt inn og pila blir rød) – det gjelder alltid på berøringsskjerm.
if (BERORING && "IntersectionObserver" in window) {
  const synligeMobil = new Set();
  const vaktMobil = new IntersectionObserver(el => el.forEach(o => {
    if (o.isIntersecting) synligeMobil.add(o.target);
    else { synligeMobil.delete(o.target); o.target.classList.remove("i-fokus"); }
  }));
  document.querySelectorAll(".album figure, .spor-karusell figure, .prosjektkort").forEach(f => vaktMobil.observe(f));

  (function fokus() {
    const bw = innerWidth, bh = innerHeight;
    synligeMobil.forEach(f => {
      const r = f.getBoundingClientRect();
      // Avstand fra bildets midtpunkt til skjermens midtpunkt (0 = midt på)
      const dx = Math.abs(r.left + r.width / 2 - bw / 2) / bw;
      const dy = Math.abs(r.top + r.height / 2 - bh / 2) / bh;
      // Karusellen går sidelengs → sjekk både bredde og høyde. Albumet → bare høyde.
      const iKarusell = !!f.closest(".spor-karusell");
      // Prosjektkortene er lave, så der gjelder bare kortet som ligger midt på skjermen
      const grense = f.classList.contains("prosjektkort") ? (r.height / 2) / bh : 0.25;
      f.classList.toggle("i-fokus", dy < grense && (!iKarusell || dx < 0.22));
    });
    requestAnimationFrame(fokus);
  })();
}


/* ---------------------------------------------------------------------
   9c. BÅNDET SOM REAGERER PÅ SCROLLING
   Det røde båndet ruller av seg selv, går fortere jo raskere du
   scroller, og snur retning når du scroller oppover.
   (Slås av under «Effekter» – da ruller det jevnt som før.)
   --------------------------------------------------------------------- */
const bandSpor = $("band");
if (INN.bandScroll && !ROLIG) {
  bandSpor.classList.add("js-styrt");       // slår av CSS-animasjonen
  let x = 0, retning = 1, sistY = scrollY, ekstra = 0, sistT = performance.now();
  (function rull(t) {
    const dt = Math.min(64, t - sistT) / 1000;    // sekunder siden forrige bilde
    sistT = t;
    const dy = scrollY - sistY;                   // hvor langt det er scrollet siden sist
    sistY = scrollY;
    if (dy > 0) retning = 1;                      // ned → båndet går mot venstre
    else if (dy < 0) retning = -1;                // opp → båndet går mot høyre
    // Ekstra fart fra scrollingen, myk opp og ned (0.08 = hvor raskt den roer seg)
    ekstra += (Math.min(Math.abs(dy) * 45, 2600) - ekstra) * 0.08;
    const halv = bandSpor.scrollWidth / 2;        // teksten står to ganger, så halvparten = én runde
    const grunnfart = halv / 30;                  // samme fart som før: én runde på 30 sekunder
    x -= (grunnfart + ekstra) * retning * dt;
    if (x <= -halv) x += halv;                    // start på nytt uten hopp
    if (x > 0) x -= halv;
    bandSpor.style.transform = "translate3d(" + x + "px,0,0)";
    requestAnimationFrame(rull);
  })(performance.now());
}


/* ---------------------------------------------------------------------
   10. TEKST SOM GLIR INN NÅR DU SCROLLER
   - settTittel() deler en overskrift opp i linjer og bokstaver.
     Hver bokstav ligger i en "maske" og glir opp fra under linja.
   - Elementer med klassen "avslor", "avslor-linje" eller "avslor-fade"
     får klassen "vist" når de kommer inn på skjermen, og CSS gjør
     resten (style.css del 10b).
   --------------------------------------------------------------------- */

// valg.bokstaver=false → hele ord glir inn i stedet for enkeltbokstaver.
// (Ingenting glir inn før lasteskjermen er borte – se del 16.)
function settTittel(el, arr, valg = {}) {
  const linjeListe = liste(arr).map(String);
  el.innerHTML = "";
  el.setAttribute("aria-label", linjeListe.join(" "));   // skjermlesere leser hele teksten
  el.classList.add("avslor");
  let n = 0;                                              // teller for forsinkelse
  // Struktur: linje (.maske) → ord (.ord, klipper bort det som er utenfor) → bokstav (.bokstav, glir opp)
  // Hvert ord har sin egen "maske", så lange linjer kan brytes pent på mobil.
  linjeListe.forEach((tekst, li) => {
    const linje = lag("span", "maske");
    linje.setAttribute("aria-hidden", "true");
    tekst.split(" ").filter(Boolean).forEach((ord, oi) => {
      if (oi) linje.append(" ");                          // vanlig mellomrom = linjen kan brytes her
      const ordBoks = lag("span", "ord");
      if (valg.bokstaver === false) {
        const b = lag("span", "bokstav", ord);            // hele ordet glir inn samlet
        b.style.setProperty("--i", li * 4 + oi);
        ordBoks.append(b);
      } else {
        [...ord].forEach(tegn => {
          const b = lag("span", "bokstav", tegn);
          b.style.setProperty("--i", n++);
          ordBoks.append(b);
        });
        n++;                                              // litt pause mellom ordene
      }
      linje.append(ordBoks);
    });
    el.append(linje);
  });
}

// IntersectionObserver sier fra når et element kommer inn på skjermen
let avslorer = null;
function startAvsloring() {
  const alle = document.querySelectorAll(".avslor,.avslor-linje,.avslor-fade");
  if (ROLIG || !("IntersectionObserver" in window)) {
    alle.forEach(e => e.classList.add("vist", "ferdig"));   // vis alt med en gang
    return;
  }
  // Prosjektnavnene (.avslor-linje) er helt klippet bort før de vises, og da
  // regner nettleseren dem som usynlige. Derfor følger vi med på elementet
  // rundt (<li>) i stedet, og animerer lenken inni.
  const hvem = new Map();                                 // det vi følger med på → det som skal animeres
  alle.forEach(e => {
    // Tekst på det store bildet øverst er alltid synlig når siden åpnes,
    // så den glir inn med en gang (uten å vente på at den "kommer inn")
    if (e.closest(".hero")) {
      e.classList.add("vist");
      setTimeout(() => e.classList.add("ferdig"), 2500);
      return;
    }
    hvem.set(e.classList.contains("avslor-linje") ? e.parentElement : e, e);
  });

  avslorer = new IntersectionObserver(elementer => {
    elementer.forEach(o => {
      if (o.isIntersecting) {
        const el = hvem.get(o.target);
        el.classList.add("vist");
        avslorer.unobserve(o.target);                     // animer bare én gang
        setTimeout(() => el.classList.add("ferdig"), 2500);   // animasjonen er over
      }
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -5% 0px" });
  hvem.forEach((_, mal) => avslorer.observe(mal));
}


/* ---------------------------------------------------------------------
   11. LOGOEN SOM KRYMPER NÅR MAN SCROLLER
   Logoen starter midt på skjermen i full bredde (samme sted som på
   lasteskjermen) og glir opp i hjørnet og blir mindre når du scroller.
   --------------------------------------------------------------------- */
const logo = $("logo"), pad = () => parseFloat(getComputedStyle(logo).left);
let full = 1, liten = 1, bandH = 0, hFull = 0, senter = 0, sistW = 0;

// Måler hvor stor skriften må være for at logoen skal fylle bredden
function mål() {
  const bredde = document.documentElement.clientWidth;   // bredde uten rullefelt
  logo.style.transform = "none";
  logo.style.fontSize = "100px";                         // mål alltid ved 100px
  const r = logo.getBoundingClientRect();
  const maalBredde = bredde - pad() * 2;
  const fs = 100 * maalBredde / r.width;                 // regn ut riktig skriftstørrelse
  logo.style.fontSize = fs + "px";
  hFull = r.height * fs / 100;
  full = maalBredde;
  // Størrelsen logoen krymper til (mindre på mobil)
  liten = Math.min(Math.max(bredde < 700 ? 140 : 170, bredde * .2), 300);
  bandH = $("bandboks").offsetHeight;
  sistW = bredde;
  document.documentElement.style.setProperty("--logo-fs", fs + "px");   // lasteskjermen bruker samme størrelse
  plasser();
  document.body.classList.add("fit");
}
function plasser() {
  senter = (innerHeight - hFull) / 2;                    // midt på skjermen i høyden
  document.documentElement.style.setProperty("--logo-top", senter + "px");
  oppdater();
}
// Kjøres hver gang du scroller
function oppdater() {
  if (SIDE !== "forside") {
    // Prosjektsiden (og «Alle prosjekter») går rett på saken: logoen er liten i hjørnet hele tiden.
    // Når det røde båndet når toppen, skyves logoen ned under det.
    const bandTopp = $("bandboks").getBoundingClientRect().top;
    logo.style.top = (16 + Math.max(0, bandH - Math.max(0, bandTopp))) + "px";
    const pcP = Math.min(1, scrollY / (innerHeight * .8));   // hvit over bildet → rød under
    logo.style.color = "rgb(255," + Math.round(255 - 218 * pcP) + "," + Math.round(255 * (1 - pcP)) + ")";
    logo.style.transform = "scale(" + (liten / full) + ")";
    return;
  }
  // p går fra 0 til 1 i løpet av de første 75 % av skjermhøyden
  const p = Math.min(1, scrollY / (innerHeight * .75)),
        e = p * p * (3 - 2 * p);                         // "smoothstep" = myk start og slutt
  const slutt = 16 + bandH;                              // rett under det røde båndet
  logo.style.top = (senter + (slutt - senter) * e) + "px";
  // Hvit → rød i begynnelsen av scrollingen
  const pc = Math.min(1, scrollY / (innerHeight * .35));
  logo.style.color = "rgb(255," + Math.round(255 - 218 * pc) + "," + Math.round(255 * (1 - pc)) + ")";
  logo.style.transform = "scale(" + (1 + (liten / full - 1) * e) + ")";
}
addEventListener("scroll", oppdater, { passive: true });
// Ved endring av vindusstørrelse: mål på nytt bare hvis bredden endret seg
// (på mobil endres høyden når adressefeltet skjules – da holder det å flytte)
addEventListener("resize", () => {
  document.documentElement.clientWidth !== sistW ? mål() : plasser();
});
// Vent til fonten er lastet før vi måler, ellers blir målingen feil
(document.fonts ? document.fonts.ready : Promise.resolve()).then(mål);


/* ---------------------------------------------------------------------
   12. MYK SCROLLING (Lenis)
   Lenis gjør at siden glir mykt etter når du scroller med mus eller
   styreflate, som på Superglow. På mobil brukes telefonens egen
   scrolling (den er allerede myk). Biblioteket ligger i vendor/lenis.min.js.

   lerp: hvor raskt siden tar igjen scrollingen (0.05 = veldig mykt,
         0.15 = raskere). Endre tallet for å justere følelsen.
   --------------------------------------------------------------------- */
let lenis = null;
if (window.Lenis && !ROLIG) {
  lenis = new Lenis({
    lerp: 0.085,
    wheelMultiplier: 1,
    anchors: true,        // lenker som #arbeid glir også mykt
    autoRaf: true         // Lenis oppdaterer seg selv hvert bilde
  });
}
// Stopper/starter scrolling (brukes når meny, lysboks eller innlogging er åpen)
function stoppScroll(stopp) {
  if (!lenis) return;
  stopp ? lenis.stop() : lenis.start();
}
// Scroller til toppen – mykt med Lenis, ellers med nettleserens egen
function tilToppen() {
  if (lenis) lenis.scrollTo(0, { duration: 1.6 });
  else scrollTo({ top: 0, behavior: ROLIG ? "auto" : "smooth" });
}


/* ---------------------------------------------------------------------
   13. HAMBURGERMENYEN, HJEM-KNAPPEN OG TASTATUR
   --------------------------------------------------------------------- */
const knapp = $("menyknapp"), meny = $("meny");

// vis=true åpner menyen, vis=false lukker den
function veksle(vis) {
  if (meny.hidden === !vis) return;                     // allerede slik
  meny.hidden = !vis;
  knapp.setAttribute("aria-expanded", vis);
  document.body.classList.toggle("meny-apen", vis);     // CSS skjuler logoen når denne klassen finnes
  stoppScroll(vis);
}
knapp.onclick = () => veksle(meny.hidden);
meny.querySelectorAll("a").forEach(a => a.addEventListener("click", () => veksle(false)));

// "Hjem" skal alltid gå helt til toppen. På forsiden scroller vi selv
// (forsiden står "sticky", så #hjem stopper ikke alltid helt øverst).
// På prosjektsiden er Hjem en vanlig lenke tilbake til forsiden.
document.querySelectorAll('a[href="#hjem"]').forEach(lenke => {
  lenke.addEventListener("click", e => {
    e.preventDefault();                       // stopp den vanlige hoppingen
    e.stopImmediatePropagation();             // la ikke Lenis håndtere denne lenken
    veksle(false);
    tilToppen();
    history.replaceState(null, "", location.pathname + location.search);   // fjern #hjem fra adressen
  }, true);
});

addEventListener("keydown", e => {
  if (e.key === "Escape") { veksle(false); lukk(); lukkInnlogging(); }
  if (!lys.hidden) {
    if (e.key === "ArrowLeft") bla(-1);
    if (e.key === "ArrowRight") bla(1);
  }
});


/* ---------------------------------------------------------------------
   14. DEN RØDE PRIKKEN OG KONTAKTSIRKELEN
   --------------------------------------------------------------------- */
// Prikken flytter seg 18 % av avstanden mot musa hvert bilde, så den
// henger litt etter og beveger seg mykt.
const prikk = $("prikk");
let px = 0, py = 0, mx = 0, my = 0;
addEventListener("mousemove", e => { mx = e.clientX; my = e.clientY; prikk.style.opacity = 1; });
(function f() {
  px += (mx - px) * .18;
  py += (my - py) * .18;
  prikk.style.transform = `translate(${px}px,${py}px)`;
  requestAnimationFrame(f);
})();

// Merk når du har scrollet forbi det meste av det store bildet øverst
// (brukes på mobil for å vise kontaktsirkelen først da)
const sjekkTopp = () => document.body.classList.toggle("forbi-topp", scrollY > innerHeight * .6);
addEventListener("scroll", sjekkTopp, { passive: true });
sjekkTopp();

// Merk når prosjektlisten er på skjermen (CSS skjuler da kontaktsirkelen
// på mobil, så den ikke ligger oppå pilene på prosjektkortene)
if ("IntersectionObserver" in window) {
  const iBildet = new Set();
  const vaktListe = new IntersectionObserver(el => {
    el.forEach(o => o.isIntersecting ? iBildet.add(o.target) : iBildet.delete(o.target));
    document.body.classList.toggle("over-prosjekter", iBildet.size > 0);
  });
  document.querySelectorAll(".prosjekter ul").forEach(u => vaktListe.observe(u));
}

// Skjul kontaktsirkelen mens bunnen (footeren) er synlig på skjermen
if ("IntersectionObserver" in window) {
  new IntersectionObserver(([f]) => document.body.classList.toggle("fot-synlig", f.isIntersecting),
    { threshold: 0.25 }).observe(document.querySelector("footer"));
}


/* ---------------------------------------------------------------------
   15. INNLOGGING
   Selve sjekken av brukernavn og passord skjer i admin/felles.js.
   Her styres bare boksen som vises.
   --------------------------------------------------------------------- */
const innBoks = $("innlogging"), innSkjema = $("innSkjema"), innMelding = $("innMelding");
const loggInnKnapp = $("loggInnKnapp");

// Er du allerede innlogget (i denne fanen), går knappen rett til redigering
if (Innlogging.hentOkt()) loggInnKnapp.textContent = "Rediger siden";

loggInnKnapp.onclick = () => {
  if (Innlogging.hentOkt()) { location.href = "admin/"; return; }
  veksle(false);
  innBoks.hidden = false;
  stoppScroll(true);
  innMelding.textContent = "";
  innMelding.className = "inn-melding";
  innSkjema.epost.focus();
};
function lukkInnlogging() {
  if (innBoks.hidden) return;
  innBoks.hidden = true;
  stoppScroll(false);
}
innBoks.querySelector(".lukk").onclick = lukkInnlogging;
innBoks.addEventListener("click", e => { if (e.target === innBoks) lukkInnlogging(); });

innSkjema.addEventListener("submit", async e => {
  e.preventDefault();                       // hindrer at siden lastes på nytt
  const send = innSkjema.querySelector("button[type=submit]");
  send.disabled = true;
  innMelding.className = "inn-melding";
  innMelding.textContent = "Sjekker …";
  try {
    // "" = nettsidens rotmappe (der admin/ ligger)
    await Innlogging.loggInn(innSkjema.epost.value, innSkjema.passord.value, "");
    innMelding.textContent = "Innlogget! Åpner redigering …";
    location.href = "admin/";
  } catch (feil) {
    innMelding.classList.add("feil");
    if (feil.kode === "ikke-oppsett") {
      innMelding.innerHTML = 'Innlogging er ikke satt opp ennå. <a href="admin/#oppsett">Sett opp nå</a>';
    } else {
      innMelding.textContent = feil.message;
    }
  } finally {
    send.disabled = false;
  }
});


/* ---------------------------------------------------------------------
   16. NÅR SIDEN ER FERDIG LASTET
   Mål logoen en siste gang, fjern lasteskjermen og start animasjonene
   som skal skje når tekst kommer inn på skjermen.
   --------------------------------------------------------------------- */
let erFerdig = false;
// Ble siden lastet på nytt (F5 / oppdater)? Da skal forsiden starte helt fra toppen.
// Nettleseren prøver selv å hoppe tilbake dit du var, så vi tvinger den til toppen.
const lastetPaNytt = (performance.getEntriesByType("navigation")[0] || {}).type === "reload";
function ferdig() {
  if (erFerdig) return;
  erFerdig = true;
  if (lastetPaNytt && SIDE === "forside") {
    const tilNull = () => { scrollTo(0, 0); if (lenis) lenis.scrollTo(0, { immediate: true, force: true }); };
    tilNull();
    setTimeout(tilNull, 80);    // én gang til, i tilfelle nettleseren hopper etter oss
  }
  mål();
  // Prosjektsiden har ingen stor logo-intro, så lasteskjermen forsvinner raskt
  setTimeout(() => {
    document.body.classList.add("klar");
    startAvsloring();
  }, SIDE === "forside" ? 700 : 100);
}
// Hvis siden allerede er ferdig lastet når denne filen kjører, start med en gang
if (document.readyState === "complete") ferdig();
else addEventListener("load", ferdig);
