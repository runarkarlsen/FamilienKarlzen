/* =====================================================================
   SCRIPT.JS – får nettsiden til å fungere
   ---------------------------------------------------------------------
   Denne filen leser innholdet fra content.js (objektet SITE) og fyller
   det inn i boksene i index.html. Den styrer også alt som beveger seg.

   Delene i filen:
    1. Små hjelpefunksjoner
    2. Fyll inn tekst fra content.js
    3. Forsidebilder som bytter
    4. Prosjektlisten og bildet som følger musa
    5. Bildekarusellen og lysboksen (stort bilde)
    6. Logoen som krymper når man scroller
    7. Hamburgermenyen og tastatur
    8. Den røde prikken som følger musa
    9. Innlogging
   10. Når siden er ferdig lastet
   ===================================================================== */


/* ---------------------------------------------------------------------
   1. HJELPEFUNKSJONER
   --------------------------------------------------------------------- */

// $("id") er en kortversjon av document.getElementById("id")
const $ = id => document.getElementById(id);

// Sikrer at noe alltid er en liste, også om feltet mangler i content.js
const liste = v => Array.isArray(v) ? v : (v ? [v] : []);

// Setter inn en liste med tekstlinjer i et element, med linjeskift mellom.
// textContent brukes (ikke innerHTML), så tekst aldri kan tolkes som kode.
const linjer = (el, arr) => {
  el.innerHTML = "";
  liste(arr).forEach((t, i) => {
    if (i) el.append(document.createElement("br"));
    el.append(t);
  });
};

// Gjentar en tekst n ganger med " • " imellom (brukes i rullende bånd)
const rep = (t, n) => (t + " • ").repeat(n);

// Tittelen i nettleserfanen
document.title = SITE.navn;


/* ---------------------------------------------------------------------
   2. FYLL INN TEKST FRA CONTENT.JS
   --------------------------------------------------------------------- */
$("logo").textContent = SITE.navn;
$("loaderLogo").textContent = SITE.navn;
$("fotLogo").textContent = SITE.navn;
$("kopiNavn").textContent = SITE.navn;

linjer($("heroTekst"), SITE.heroTekst);
linjer($("prosjekterTittel"), SITE.prosjekterTittel);
linjer($("karusellTittel"), SITE.karusellTittel);
linjer($("omTittel"), SITE.omTittel);
linjer($("fotUnder"), SITE.fotUndertittel);

// Hvert element i omTekst blir et eget avsnitt <p>
liste(SITE.omTekst).forEach(t => {
  const p = document.createElement("p");
  p.textContent = t;
  $("omTekst").append(p);
});

// Årstallet i bunnen oppdateres automatisk
$("aar").textContent = new Date().getFullYear();

// Lenker i bunnen
$("insta").href = SITE.instagram || "#";
$("insta").textContent = SITE.folgOss;
$("personvern").href = SITE.personvern || "#";
$("epost").href = "mailto:" + SITE.epost;
$("epost").textContent = SITE.epost;
$("kontaktboks").href = "mailto:" + SITE.epost;

// Rullende tekster. Teksten står to ganger, så løkken blir sømløs (se style.css del 6)
$("band").textContent = rep(SITE.band, 10) + rep(SITE.band, 10);
$("kontaktBand").textContent = rep(SITE.kontaktBand, 8);
$("sirkelTekst").textContent = (SITE.kontaktBand + " • ").repeat(2);


/* ---------------------------------------------------------------------
   3. FORSIDEBILDER SOM BYTTER
   Alle bildene legges oppå hverandre. Hvert 5. sekund flyttes klassen
   "synlig" til neste bilde, og CSS tar seg av den myke overgangen.
   --------------------------------------------------------------------- */
const hb = $("heroBilder");
liste(SITE.heroBilder).forEach(s => {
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


/* ---------------------------------------------------------------------
   4. PROSJEKTLISTEN OG BILDET SOM FØLGER MUSA
   Når musa holdes over et prosjektnavn vises bildet oppe til høyre for
   pekeren. Tre ekstra kopier henger etter med ulik fart.
   (Skjules på mobil/nettbrett i style.css, siden det ikke finnes mus der.)
   --------------------------------------------------------------------- */
const fh = $("forhandsvisning"),
      hoved = fh.querySelector(".hoved"),
      lag = [hoved, fh.querySelector(".sp1"), fh.querySelector(".sp2"), fh.querySelector(".sp3")],
      fart = [.28, .17, .11, .07];            // lavere tall = henger mer etter
const pos = lag.map(() => ({ x: 0, y: 0 }));  // nåværende posisjon for hvert lag
let cx = 0, cy = 0, vis = false;              // musas posisjon og om bildet vises
const OFFSET_X = 22, OFFSET_Y = 20;           // avstand fra pekeren

addEventListener("mousemove", e => { cx = e.clientX; cy = e.clientY; });

// Hvor bildet skal være: litt til høyre og over pekeren
function maal() { return { x: cx + OFFSET_X, y: cy - hoved.offsetHeight - OFFSET_Y }; }

function visBilde(src, e) {
  cx = e.clientX; cy = e.clientY;
  hoved.src = src;
  lag.slice(1).forEach(l => l.style.backgroundImage = "url('" + src + "')");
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
      lag[i].style.transform = "translate(" + p.x + "px," + p.y + "px)";
    });
  }
  requestAnimationFrame(f);
})();

// Lager én lenke per prosjekt i content.js
liste(SITE.prosjekter).forEach(p => {
  const li = document.createElement("li"), a = document.createElement("a");
  a.href = p.lenke || "#";
  a.textContent = p.navn;
  a.dataset.text = p.navn;                  // brukes av CSS (::before/::after) til konturen
  if (p.bilde) {
    a.addEventListener("mouseenter", e => visBilde(p.bilde, e));
    a.addEventListener("mouseleave", skjulBilde);
  }
  li.append(a);
  $("prosjektListe").append(li);
});


/* ---------------------------------------------------------------------
   5. BILDEKARUSELL OG LYSBOKS
   Bildene settes på rad to ganger etter hverandre. Raden flyttes -50 %
   i en evig løkke (se style.css). Klikk på et bilde åpner det stort.
   --------------------------------------------------------------------- */
const karBilder = liste(SITE.karusell);
const lys = $("lysboks"), lysBilde = $("lysBilde");
let naa = 0;                                // bildet som vises i lysboksen nå
const antall = karBilder.length;

function apne(n) {
  naa = n;
  lysBilde.src = karBilder[naa];
  lys.hidden = false;
  document.body.classList.add("lys-apen");
  lys.querySelector(".lukk").focus();
}
function lukk() { lys.hidden = true; document.body.classList.remove("lys-apen"); }
function bla(d) { naa = (naa + d + antall) % antall; lysBilde.src = karBilder[naa]; }

// Ett klikk-lytter for hele lysboksen: finner ut hva som ble klikket
lys.addEventListener("click", e => {
  if (e.target === lys || e.target.classList.contains("lukk")) lukk();
  else if (e.target.classList.contains("forrige")) bla(-1);
  else if (e.target.classList.contains("neste")) bla(1);
});

// Sveip til siden på mobil for å bla i lysboksen
let sveipStart = null;
lys.addEventListener("touchstart", e => { sveipStart = e.touches[0].clientX; }, { passive: true });
lys.addEventListener("touchend", e => {
  if (sveipStart === null) return;
  const dx = e.changedTouches[0].clientX - sveipStart;
  if (Math.abs(dx) > 50) bla(dx < 0 ? 1 : -1);
  sveipStart = null;
});

if (antall) {
  const spor = document.createElement("div");
  spor.className = "kar-spor";
  // Hvor mange ganger bildene må gjentas for å fylle skjermen
  const bildebredde = Math.min(innerWidth * .72, 380) + 16;
  const gjenta = Math.max(1, Math.ceil(innerWidth * 1.2 / (antall * bildebredde)));

  // klon=true → kopien skjules for skjermlesere og tastatur
  const lagSett = klon => {
    for (let r = 0; r < gjenta; r++) karBilder.forEach((src, n) => {
      const f = document.createElement("figure"),
            k = document.createElement("button"),
            i = new Image();
      k.type = "button";
      k.setAttribute("aria-label", "Åpne bilde " + (n + 1) + " stort");
      if (klon) { f.setAttribute("aria-hidden", "true"); k.tabIndex = -1; }
      i.src = src; i.alt = ""; i.loading = "lazy";  // lazy = lastes først når det trengs
      i.onerror = () => i.remove();
      k.onclick = () => apne(n);
      k.append(i); f.append(k); spor.append(f);
    });
  };
  lagSett(false);
  lagSett(true);
  // Farten avhenger av antall bilder, så hvert bilde ruller like fort
  spor.style.setProperty("--tid", Math.max(30, antall * gjenta * 7) + "s");   // lavere tall = raskere
  $("karusell").append(spor);
}


/* ---------------------------------------------------------------------
   6. LOGOEN SOM KRYMPER NÅR MAN SCROLLER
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
   7. HAMBURGERMENYEN OG TASTATUR
   --------------------------------------------------------------------- */
const knapp = $("menyknapp"), meny = $("meny");

// vis=true åpner menyen, vis=false lukker den
function veksle(vis) {
  meny.hidden = !vis;
  knapp.setAttribute("aria-expanded", vis);
  document.body.classList.toggle("meny-apen", vis);   // CSS skjuler logoen når denne klassen finnes
}
knapp.onclick = () => veksle(meny.hidden);
meny.querySelectorAll("a").forEach(a => a.onclick = () => veksle(false));

/* "Hjem" (i menyen, i bunnen og logoen) skal alltid gå helt til toppen.
   Forsiden står "sticky", så en vanlig #hjem-lenke stopper ikke alltid
   helt øverst. Derfor scroller vi selv til punkt 0. */
document.querySelectorAll('a[href="#hjem"]').forEach(lenke => {
  lenke.addEventListener("click", e => {
    e.preventDefault();                       // stopp den vanlige hoppingen
    veksle(false);                            // lukk menyen hvis den er åpen
    const rolig = matchMedia("(prefers-reduced-motion: reduce)").matches;
    scrollTo({ top: 0, behavior: rolig ? "auto" : "smooth" });
    history.replaceState(null, "", location.pathname + location.search);   // fjern #hjem fra adressen
  });
});

addEventListener("keydown", e => {
  if (e.key === "Escape") { veksle(false); lukk(); lukkInnlogging(); }
  if (!lys.hidden) {
    if (e.key === "ArrowLeft") bla(-1);
    if (e.key === "ArrowRight") bla(1);
  }
});


/* ---------------------------------------------------------------------
   8. DEN RØDE PRIKKEN
   Prikken flytter seg 18 % av avstanden mot musa hvert bilde, så den
   henger litt etter og beveger seg mykt.
   --------------------------------------------------------------------- */
const prikk = $("prikk");
let px = 0, py = 0, mx = 0, my = 0;
addEventListener("mousemove", e => { mx = e.clientX; my = e.clientY; prikk.style.opacity = 1; });
(function f() {
  px += (mx - px) * .18;
  py += (my - py) * .18;
  prikk.style.transform = `translate(${px}px,${py}px)`;
  requestAnimationFrame(f);
})();


/* Skjul kontaktsirkelen mens bunnen (footeren) er synlig på skjermen.
   IntersectionObserver sier fra når et element kommer inn i eller ut av bildet. */
if ("IntersectionObserver" in window) {
  new IntersectionObserver(([f]) => document.body.classList.toggle("fot-synlig", f.isIntersecting),
    { threshold: 0.25 }).observe(document.querySelector("footer"));
}


/* ---------------------------------------------------------------------
   9. INNLOGGING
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
  innMelding.textContent = "";
  innMelding.className = "inn-melding";
  innSkjema.brukernavn.focus();
};
function lukkInnlogging() { innBoks.hidden = true; }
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
    await Innlogging.loggInn(innSkjema.brukernavn.value, innSkjema.passord.value, "");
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
   10. NÅR SIDEN ER FERDIG LASTET
   Mål logoen en siste gang og fjern lasteskjermen.
   --------------------------------------------------------------------- */
function ferdig() {
  mål();
  setTimeout(() => document.body.classList.add("klar"), 700);
}
// Hvis siden allerede er ferdig lastet når denne filen kjører, start med en gang
if (document.readyState === "complete") ferdig();
else addEventListener("load", ferdig);
