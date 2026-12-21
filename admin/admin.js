/* =====================================================================
   ADMIN/ADMIN.JS – redigeringssiden
   ---------------------------------------------------------------------
   Slik henger det sammen:
   - Innholdet på nettsiden ligger i content.js i GitHub-repoet ditt.
   - Når du logger inn, henter vi content.js og bildelisten fra GitHub.
   - Du endrer i skjemaene. Endringene ligger først bare i nettleseren.
   - "Lagre endringer" skriver en ny content.js til GitHub.
   - Nye bilder lastes opp til images/ med en gang du velger dem.
   - GitHub Pages bygger nettsiden på nytt, og etter ca. 1 minutt
     ser alle besøkende endringene.

   Delene i filen:
    1. Hjelpefunksjoner
    2. Visninger (logg inn / oppsett / rediger)
    3. Logg inn
    4. Oppsett første gang
    5. Lese og skrive filer på GitHub
    6. Hente innholdet
    7. Tegne skjemaene
    8. Bilderekker og prosjektliste
    9. Bildebiblioteket og bildevelgeren
   10. Opplasting av bilder
   11. Lagre, logg ut og bytt passord
   12. Start
   ===================================================================== */

(function () {

  /* -------------------------------------------------------------------
     1. HJELPEFUNKSJONER
     ------------------------------------------------------------------- */
  const $ = id => document.getElementById(id);

  // Lager et HTML-element. Eksempel: el("button", {class:"knapp", onclick: f}, "Tekst")
  // Tekst legges inn som ren tekst, så innhold aldri kan bli kjørt som kode.
  function el(tag, egenskaper = {}, ...barn) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(egenskaper)) {
      if (v === undefined || v === null) continue;
      if (k === "class") e.className = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else if (k in e) e[k] = v;
      else e.setAttribute(k, v);
    }
    barn.flat().forEach(b => { if (b !== null && b !== undefined && b !== false) e.append(b); });
    return e;
  }

  // Viser en melding under et skjema. type = "", "ok" eller "feil"
  function melding(id, tekst, type = "") {
    const m = $(id);
    m.textContent = tekst;
    m.className = "melding " + type;
  }

  // Viser status i verktøylinjen øverst
  function settStatus(tekst, type = "") {
    const s = $("status");
    s.textContent = tekst;
    s.className = "status " + type;
  }

  // Sikrer at et felt er en liste
  const liste = v => Array.isArray(v) ? v : (v ? [v] : []);

  // Bytter plass på to elementer i en liste (brukes av pilknappene)
  function flytt(arr, fra, til) {
    if (til < 0 || til >= arr.length) return;
    const [x] = arr.splice(fra, 1);
    arr.splice(til, 0, x);
  }


  /* -------------------------------------------------------------------
     2. VISNINGER
     Bare én av de tre seksjonene i admin/index.html vises om gangen.
     ------------------------------------------------------------------- */
  let okt = null;   // innloggingen: { token, eier, repo, gren, bruker }

  function vis(navn) {
    ["Login", "Oppsett", "Rediger"].forEach(n => $("vis" + n).hidden = (n !== navn));
  }

  // Bestemmer hva som skal vises når siden åpnes (eller adressen endres)
  function start() {
    if (location.hash === "#oppsett") { vis("Oppsett"); return; }
    okt = Innlogging.hentOkt();
    if (okt) {
      vis("Rediger");
      if (!data) lastAlt();          // hent innholdet første gang
    } else {
      vis("Login");
      $("loginSkjema").brukernavn.focus();
    }
  }
  addEventListener("hashchange", start);


  /* -------------------------------------------------------------------
     3. LOGG INN
     ------------------------------------------------------------------- */
  $("loginSkjema").addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target, knapp = f.querySelector("button[type=submit]");
    knapp.disabled = true;
    melding("loginMelding", "Sjekker … (tar et par sekunder)");
    try {
      // "../" fordi admin-siden ligger én mappe under nettsidens rot
      await Innlogging.loggInn(f.brukernavn.value, f.passord.value, "../");
      f.reset();
      melding("loginMelding", "");
      start();
    } catch (feil) {
      if (feil.kode === "ikke-oppsett") {
        melding("loginMelding", "Innlogging er ikke satt opp ennå. Trykk «Første gang?» under.", "feil");
      } else {
        melding("loginMelding", feil.message, "feil");
      }
    } finally {
      knapp.disabled = false;
    }
  });


  /* -------------------------------------------------------------------
     4. OPPSETT FØRSTE GANG
     Sjekker GitHub-nøkkelen, krypterer den med brukernavn og passord,
     og lagrer resultatet som admin/nokkel.json i repoet.
     ------------------------------------------------------------------- */
  $("oppsettSkjema").addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target, knapp = f.querySelector("button[type=submit]");
    if (f.passord.value !== f.passord2.value) {
      melding("oppsettMelding", "Passordene er ikke like.", "feil");
      return;
    }
    knapp.disabled = true;
    try {
      // Midlertidig innlogging med nøkkelen som ble limt inn
      okt = {
        token: f.token.value.trim(),
        eier: f.eier.value.trim(),
        repo: f.repo.value.trim(),
        gren: f.gren.value.trim() || "main",
        bruker: f.brukernavn.value.trim()
      };

      melding("oppsettMelding", "1/3 Sjekker GitHub-nøkkelen …");
      const info = await GitHub(okt, "repos/" + okt.eier + "/" + okt.repo);
      if (info.permissions && !info.permissions.push) {
        throw new Error("Nøkkelen kan lese repoet, men ikke skrive. Sett «Contents» til «Read and write».");
      }

      melding("oppsettMelding", "2/3 Krypterer nøkkelen med passordet ditt …");
      await lagreNokkelfil(f.brukernavn.value, f.passord.value, "Oppsett av innlogging");

      melding("oppsettMelding", "3/3 Ferdig! Du er logget inn.", "ok");
      Innlogging.lagreOkt(okt);
      f.reset();
      // Fjern #oppsett fra adressen og gå til redigering
      history.replaceState(null, "", location.pathname);
      start();
    } catch (feil) {
      okt = null;
      melding("oppsettMelding", feil.message, "feil");
    } finally {
      knapp.disabled = false;
    }
  });

  // Krypterer GitHub-nøkkelen og lagrer admin/nokkel.json (brukes av oppsett og bytt passord)
  async function lagreNokkelfil(brukernavn, passord, commitMelding) {
    const kryptert = await Krypto.krypter(okt.token, brukernavn, passord);
    const fil = {
      beskrivelse: "Kryptert GitHub-nøkkel for redigeringssiden. Kan ikke leses uten riktig brukernavn og passord.",
      eier: okt.eier, repo: okt.repo, gren: okt.gren,
      ...kryptert,
      oppdatert: new Date().toISOString()
    };
    const sha = await finnSha("admin/nokkel.json");
    await lagreFil("admin/nokkel.json", Base64.fraTekst(JSON.stringify(fil, null, 2) + "\n"), commitMelding, sha);
  }


  /* -------------------------------------------------------------------
     5. LESE OG SKRIVE FILER PÅ GITHUB
     GitHub sitt "contents"-API: GET henter, PUT lagrer, DELETE sletter.
     "sha" er en fingeravtrykk-kode for filens nåværende versjon. Den må
     sendes med når man endrer eller sletter, så man ikke overskriver
     noe en annen har endret i mellomtiden.
     ------------------------------------------------------------------- */
  const kodSti = sti => sti.split("/").map(encodeURIComponent).join("/");
  const repoSti = sti => "repos/" + okt.eier + "/" + okt.repo + "/contents/" + kodSti(sti);

  function hentFil(sti) {
    return GitHub(okt, repoSti(sti) + "?ref=" + encodeURIComponent(okt.gren));
  }
  async function finnSha(sti) {
    try { return (await hentFil(sti)).sha; }
    catch (e) { if (e.status === 404) return undefined; throw e; }   // 404 = filen finnes ikke ennå
  }
  function lagreFil(sti, innholdBase64, commitMelding, sha) {
    const kropp = { message: commitMelding, content: innholdBase64, branch: okt.gren };
    if (sha) kropp.sha = sha;
    return GitHub(okt, repoSti(sti), { method: "PUT", body: JSON.stringify(kropp) });
  }
  function slettFil(sti, sha, commitMelding) {
    return GitHub(okt, repoSti(sti), {
      method: "DELETE",
      body: JSON.stringify({ message: commitMelding, sha, branch: okt.gren })
    });
  }


  /* -------------------------------------------------------------------
     6. HENTE INNHOLDET
     ------------------------------------------------------------------- */
  let data = null;          // innholdet (samme som SITE i content.js)
  let innholdSha = null;    // versjonen av content.js vi hentet
  let bibliotek = [];       // alle bildene i images/: { navn, sti, sha, url }
  const lokaleBilder = {};  // forhåndsvisning av nyopplastede bilder (sti → lokal adresse)
  let endret = false;       // finnes det ulagrede endringer?

  // Standardverdier, i tilfelle et felt mangler i content.js
  const STANDARD = {
    navn: "", epost: "", instagram: "", heroBilder: [], heroVideo: "", heroTekst: [], band: "",
    akkuratNa: { vis: false, tekst: "", oppdatert: "" },
    prosjekterTittel: [], prosjekter: [], karusellTittel: [], karusell: [],
    omTittel: [], omTekst: [], fotUndertittel: [], kontaktBand: "", folgOss: "", personvern: "#",
    bildetekster: {},
    innstillinger: { svartHvitt: true, svartHvittMobil: true, parallakse: true, bandScroll: true }
  };

  async function lastAlt() {
    settStatus("Henter fra GitHub …");
    try {
      // Henter content.js og en liste over ALLE filer i repoet (også undermapper).
      // "git/trees … recursive=1" gir hele mappetreet i ett kall.
      const [fil, tre] = await Promise.all([
        hentFil("content.js"),
        GitHub(okt, "repos/" + okt.eier + "/" + okt.repo + "/git/trees/" + encodeURIComponent(okt.gren) + "?recursive=1")
      ]);
      innholdSha = fil.sha;
      data = lesInnhold(Base64.tilTekst(fil.content));

      // Bare bildefiler under images/ tas med i biblioteket
      bibliotek = liste(tre.tree)
        .filter(f => f.type === "blob" && f.path.startsWith("images/") && /\.(jpe?g|png|gif|webp|avif|svg)$/i.test(f.path))
        .map(f => lagBibliotekPost(f.path, f.sha));
      sorterBibliotek();

      tegn();
      settStatus("Alt er lagret", "ok");
    } catch (feil) {
      $("innhold").replaceChildren(el("p", { class: "melding feil" }, "Klarte ikke å hente innholdet: " + feil.message));
      settStatus("Feil", "feil");
    }
  }

  // Kjører koden i content.js og henter ut SITE-objektet.
  // (Koden kommer fra ditt eget repo, så dette er trygt.)
  function lesInnhold(kode) {
    const site = new Function(kode + "\n;return (typeof SITE !== 'undefined') ? SITE : window.SITE;")();
    const std = JSON.parse(JSON.stringify(STANDARD));                  // egen kopi av standardverdiene
    const d = { ...std, ...JSON.parse(JSON.stringify(site)) };         // kopi + manglende felt
    // Felt som selv er objekter må fylles ut hver for seg
    d.akkuratNa = { ...std.akkuratNa, ...(d.akkuratNa || {}) };
    d.innstillinger = { ...std.innstillinger, ...(d.innstillinger || {}) };
    d.bildetekster = d.bildetekster || {};
    // Hvert prosjekt får alle feltene (nye felt for prosjektsiden legges til hvis de mangler)
    d.prosjekter = liste(d.prosjekter).map(p => ({
      navn: p.navn || "",
      lenke: (p.lenke && p.lenke !== "#") ? p.lenke : "",   // tom = egen prosjektside
      bilde: p.bilde || "",
      undertittel: p.undertittel || "",
      tekst: liste(p.tekst),
      bilder: liste(p.bilder)
    }));
    return d;
  }

  // Kalles hver gang noe endres i skjemaene
  function markerEndret() {
    endret = true;
    $("lagreKnapp").disabled = false;
    settStatus("Ulagrede endringer", "ulagret");
  }

  // Adressen til et bilde for forhåndsvisning i redigeringssiden.
  // Nye/flyttede bilder vises fra minnet til GitHub Pages har publisert dem.
  function bildeUrl(sti) {
    if (!sti) return "";
    if (lokaleBilder[sti]) return lokaleBilder[sti];
    return "../" + sti;                       // admin/ ligger én mappe under nettsiden
  }

  /* ---------- MAPPER ----------
     images/                 felles bilder (forsiden, familiealbumet …)
     images/sommerferien/    bilder som bare hører til prosjektet SOMMERFERIEN
     Mappenavnet lages av prosjektnavnet, på samme måte som adressen til
     prosjektsiden. Endrer du navnet på et prosjekt, blir gamle bilder
     liggende i den gamle mappen (det gjør ingenting – de virker likevel). */
  const mappeFor = sti => sti.slice(0, sti.lastIndexOf("/"));            // "images/a/b.jpg" → "images/a"
  const prosjektMappe = p => "images/" + (lagSlug(p.navn) || "prosjekt");
  function lagBibliotekPost(sti, sha) {
    return { navn: sti.split("/").pop(), sti, sha, mappe: mappeFor(sti) };
  }
  // Felles bilder først, deretter mappene i alfabetisk rekkefølge
  function sorterBibliotek() {
    bibliotek.sort((a, b) =>
      (a.mappe === "images" ? 0 : 1) - (b.mappe === "images" ? 0 : 1) ||
      a.sti.localeCompare(b.sti, "nb", { numeric: true }));
  }
  // Pent navn på en mappe
  function mappeTittel(m) {
    if (m === "images") return "Felles bilder (images/)";
    const p = data.prosjekter.find(x => prosjektMappe(x) === m);
    return (p ? p.navn : m.replace("images/", "")) + " (" + m + "/)";
  }
  // Deler en liste med bilder opp i grupper per mappe: [[mappe, [bilder]], …]
  function grupperEtterMappe(bilder, forst) {
    const grupper = new Map();
    if (forst) grupper.set(forst, []);                 // ønsket mappe øverst (f.eks. prosjektets egen)
    bilder.forEach(b => { if (!grupper.has(b.mappe)) grupper.set(b.mappe, []); grupper.get(b.mappe).push(b); });
    return [...grupper].filter(([, l]) => l.length);
  }


  /* -------------------------------------------------------------------
     7. TEGNE SKJEMAENE
     Feltene er bundet til data: når du skriver, oppdateres data med en gang.
     ------------------------------------------------------------------- */

  // Alle feltene under kan brukes på hele innholdet (data) eller på ett
  // prosjekt. "obj" er objektet som skal endres, "nokkel" er feltnavnet.

  // Vanlig tekstfelt (én linje)
  function tekstFelt(etikett, nokkel, hint, obj = data) {
    return el("label", {}, etikett,
      el("input", { value: obj[nokkel] || "", placeholder: hint || "",
        oninput: e => { obj[nokkel] = e.target.value; markerEndret(); } }));
  }

  // Tekst med flere linjer, der hver linje blir en egen linje på nettsiden
  function linjeFelt(etikett, nokkel, obj = data) {
    const verdi = liste(obj[nokkel]);
    return el("label", {}, etikett + " (hver linje = ny linje)",
      el("textarea", { value: verdi.join("\n"), rows: Math.max(2, verdi.length),
        oninput: e => { obj[nokkel] = e.target.value.split("\n").map(s => s.trim()).filter(Boolean); markerEndret(); } }));
  }

  // Avsnitt: tom linje mellom hvert avsnitt
  function avsnittFelt(etikett, nokkel, obj = data) {
    return el("label", { class: "bred" }, etikett + " (tom linje mellom avsnitt)",
      el("textarea", { value: liste(obj[nokkel]).join("\n\n"), rows: 6,
        oninput: e => { obj[nokkel] = e.target.value.split(/\n\s*\n/).map(s => s.trim()).filter(Boolean); markerEndret(); } }));
  }

  // Avkrysningsboks (på/av). obj[nokkel] blir true eller false.
  function avkrysning(etikett, nokkel, obj, hjelp) {
    return el("label", { class: "avkryss" },
      el("input", { type: "checkbox", checked: !!obj[nokkel],
        onchange: e => { obj[nokkel] = e.target.checked; markerEndret(); } }),
      el("span", {}, el("strong", {}, etikett), hjelp ? el("small", {}, hjelp) : null));
  }

  // Felt for bildetekst. Teksten hører til bildet (filen), så den vises
  // samme sted uansett hvor bildet brukes (album, karusell …).
  function bildetekstFelt(sti) {
    return el("input", { class: "bildetekst", value: data.bildetekster[sti] || "", placeholder: "Bildetekst …",
      "aria-label": "Bildetekst for " + sti.split("/").pop(),
      oninput: e => {
        const v = e.target.value.trim();
        if (v) data.bildetekster[sti] = v; else delete data.bildetekster[sti];
        markerEndret();
      } });
  }

  // En seksjon (boks) med overskrift og innhold
  function seksjon(tittel, hjelp, ...innhold) {
    return el("section", { class: "seksjon" },
      el("div", { class: "seksjon-topp" }, el("h2", {}, tittel)),
      hjelp ? el("p", { class: "hjelp" }, hjelp) : null,
      ...innhold);
  }

  // Tegner hele redigeringssiden
  function tegn() {
    $("innhold").replaceChildren(
      seksjon("Generelt", "Navnet brukes i logoen, fanen og bunnen.",
        el("div", { class: "felter" },
          tekstFelt("Navn på siden", "navn"),
          tekstFelt("E-post", "epost", "hei@familienkarlsen.no"),
          tekstFelt("Instagram-lenke", "instagram", "https://www.instagram.com/…"),
          tekstFelt("Personvern-lenke", "personvern", "#"))),

      seksjon("Akkurat nå", "En liten boks med pulserende rød prikk nederst på forsidebildet. Datoen oppdateres av seg selv når du endrer teksten.",
        avkrysning("Vis «Akkurat nå» på forsiden", "vis", data.akkuratNa),
        el("div", { class: "felter" },
          el("label", { class: "bred" }, "Tekst",
            el("input", { value: data.akkuratNa.tekst, placeholder: "f.eks. Vi er på Kreta! 🌞", maxLength: 80,
              oninput: e => { data.akkuratNa.tekst = e.target.value; data.akkuratNa.oppdatert = new Date().toISOString(); markerEndret(); } })))),

      seksjon("Forsiden", "Bildene bytter automatisk hvert 5. sekund. Bruk brede bilder.",
        el("div", { class: "felter" }, linjeFelt("Tekst nederst på forsiden", "heroTekst")),
        el("h3", {}, "Forsidebilder"),
        bilderekke(data, "heroBilder"),
        videoBoks()),

      seksjon("Rødt bånd", null,
        el("div", { class: "felter" }, tekstFelt("Tekst i båndet", "band"))),

      seksjon("Prosjekter", "Bildet vises når man holder musa over navnet (på PC).",
        el("div", { class: "felter" }, linjeFelt("Overskrift", "prosjekterTittel")),
        prosjektliste()),

      seksjon("Familiealbumet (karusellen)", "Bildene glir sakte over skjermen. Bruk pilene for å endre rekkefølgen.",
        el("div", { class: "felter" }, linjeFelt("Overskrift", "karusellTittel")),
        bilderekke(data, "karusell")),

      seksjon("Om oss", null,
        el("div", { class: "felter" },
          linjeFelt("Overskrift", "omTittel"),
          avsnittFelt("Tekst", "omTekst"))),

      seksjon("Bunnen", null,
        el("div", { class: "felter" },
          linjeFelt("Rød tekst", "fotUndertittel"),
          tekstFelt("Tekst i den hvite boksen", "kontaktBand"),
          tekstFelt("Tekst på Instagram-lenken", "folgOss"))),

      seksjon("Effekter", "Slå effektene av og på. Gjelder hele nettsiden.",
        el("div", { class: "avkryss-liste" },
          avkrysning("Svart-hvitt til farge", "svartHvitt", data.innstillinger,
            "Bildene i albumene og karusellen er svart-hvitt og får farge når musa holdes over (på PC)."),
          avkrysning("Svart-hvitt på mobil og nettbrett", "svartHvittMobil", data.innstillinger,
            "Bildene er svart-hvitt og får farge når de glir inn midt på skjermen (det finnes ingen mus å holde over med)."),
          avkrysning("Parallakse", "parallakse", data.innstillinger,
            "Bildene er litt forstørret og forskyves opp og ned når du scroller."),
          avkrysning("Båndet reagerer på scrolling", "bandScroll", data.innstillinger,
            "Det røde båndet går fortere når du scroller, og snur når du scroller opp."))),

      bibliotekSeksjon(),
      passordSeksjon()
    );
  }


  /* -------------------------------------------------------------------
     8. BILDEREKKER OG PROSJEKTLISTE
     ------------------------------------------------------------------- */

  // Viser bildene i en liste med knapper for å flytte og fjerne.
  // obj[nokkel] er listen, f.eks. data.heroBilder eller et prosjekts bilder.
  // mappe = hvor nye bilder lastes opp når man trykker «Legg til bilder» her
  function bilderekke(obj, nokkel, mappe = "images") {
    const boks = el("div", { class: "bilderekke" });
    const tegnRekke = () => {
      const arr = obj[nokkel] = liste(obj[nokkel]);
      boks.replaceChildren(
        ...arr.map((sti, i) => el("div", { class: "bildekort" },
          el("img", { src: bildeUrl(sti), alt: "", loading: "lazy" }),
          el("div", { class: "filnavn", title: sti }, sti.split("/").pop()),
          bildetekstFelt(sti),
          el("div", { class: "verktoy" },
            el("button", { type: "button", class: "ikon", "aria-label": "Flytt til venstre", disabled: i === 0,
              onclick: () => { flytt(arr, i, i - 1); markerEndret(); tegnRekke(); } }, "◀"),
            el("button", { type: "button", class: "ikon", "aria-label": "Flytt til høyre", disabled: i === arr.length - 1,
              onclick: () => { flytt(arr, i, i + 1); markerEndret(); tegnRekke(); } }, "▶"),
            el("button", { type: "button", class: "ikon slett", "aria-label": "Fjern fra listen",
              onclick: () => { arr.splice(i, 1); markerEndret(); tegnRekke(); } }, "✕")))),
        el("button", { type: "button", class: "legg-til",
          onclick: () => apneVelger({ flere: true, mappe, ferdig: stier => {
            arr.push(...stier); if (stier.length) markerEndret(); tegnRekke();
          } }) }, "+ Legg til bilder"));
    };
    tegnRekke();
    return boks;
  }

  // Samme regel som i script.js: navn → adresse-del ("Hytte-turen" → "hytte-turen")
  const lagSlug = t => (t || "").toLowerCase()
    .replace(/æ/g, "ae").replace(/ø/g, "o").replace(/å/g, "a")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

  // Prosjektlisten: navn, lenke og bilde for hvert prosjekt,
  // pluss en utvidbar del med innholdet på prosjektsiden
  function prosjektliste() {
    const boks = el("div", { class: "felter", style: "grid-template-columns:1fr" });
    const tegnListe = () => {
      const arr = data.prosjekter;
      boks.replaceChildren(
        ...arr.map((p, i) => el("div", { class: "prosjektrad" },
          el("button", { type: "button", class: "velg-bilde", "aria-label": "Velg bilde for " + (p.navn || "prosjektet"),
            onclick: () => apneVelger({ flere: false, mappe: prosjektMappe(p), valgt: p.bilde ? [p.bilde] : [], ferdig: stier => {
              p.bilde = stier[0] || ""; markerEndret(); tegnListe();
            } }) },
            p.bilde ? el("img", { src: bildeUrl(p.bilde), alt: "" }) : "Velg bilde"),
          el("label", {}, "Navn",
            el("input", { value: p.navn, oninput: e => { p.navn = e.target.value; markerEndret(); } })),
          el("label", {}, "Ekstern lenke (tom = egen prosjektside)",
            el("input", { value: p.lenke, placeholder: "tom = egen side",
              oninput: e => { p.lenke = e.target.value.trim(); markerEndret(); } })),
          el("div", { class: "rad-knapper" },
            el("button", { type: "button", class: "ikon", "aria-label": "Flytt opp", disabled: i === 0,
              onclick: () => { flytt(arr, i, i - 1); markerEndret(); tegnListe(); } }, "▲"),
            el("button", { type: "button", class: "ikon", "aria-label": "Flytt ned", disabled: i === arr.length - 1,
              onclick: () => { flytt(arr, i, i + 1); markerEndret(); tegnListe(); } }, "▼"),
            el("button", { type: "button", class: "ikon slett", "aria-label": "Slett prosjektet",
              onclick: () => { if (confirm("Slette prosjektet «" + (p.navn || "uten navn") + "»?")) { arr.splice(i, 1); markerEndret(); tegnListe(); } } }, "✕")),
          // Innholdet på prosjektsiden (åpnes ved klikk)
          el("details", { class: "prosjektside" },
            el("summary", {}, "Prosjektsiden: undertittel, tekst og fotoalbum (" + liste(p.bilder).length + " bilder)"),
            el("div", { class: "felter" },
              tekstFelt("Undertittel", "undertittel", "f.eks. Sommeren 2025", p),
              avsnittFelt("Tekst på prosjektsiden", "tekst", p)),
            el("h3", {}, "Fotoalbum"),
            el("p", { class: "hjelp" }, "Nye bilder du laster opp her havner i mappen " + prosjektMappe(p) + "/"),
            bilderekke(p, "bilder", prosjektMappe(p)),
            p.lenke ? el("p", { class: "hjelp" }, "Merk: prosjektet har en ekstern lenke, så prosjektsiden brukes ikke. Tøm lenkefeltet for å bruke den.")
                    : el("p", { class: "hjelp" }, el("a", { href: "../prosjekt.html?p=" + encodeURIComponent(lagSlug(p.navn)), target: "_blank", rel: "noopener" },
                        "Åpne prosjektsiden ↗"), " (viser sist lagrede versjon)")))),
        el("div", {},
          el("button", { type: "button", class: "knapp",
            onclick: () => { arr.push({ navn: "NYTT PROSJEKT", lenke: "", bilde: "", undertittel: "", tekst: [], bilder: [] }); markerEndret(); tegnListe(); } }, "+ Nytt prosjekt")));
    };
    tegnListe();
    return boks;
  }


  /* -------------------------------------------------------------------
     9. BILDEBIBLIOTEKET OG BILDEVELGEREN
     ------------------------------------------------------------------- */

  // Hvor brukes et bilde? Returnerer en liste med steder.
  function brukesI(sti) {
    const steder = [];
    if (liste(data.heroBilder).includes(sti)) steder.push("forsiden");
    if (liste(data.karusell).includes(sti)) steder.push("familiealbumet");
    data.prosjekter.forEach(p => {
      if (p.bilde === sti) steder.push("prosjektet " + p.navn);
      if (liste(p.bilder).includes(sti)) steder.push("albumet til " + p.navn);
    });
    return steder;
  }

  // Seksjonen med alle bildene, gruppert per mappe
  function bibliotekSeksjon() {
    const grupper = el("div", { class: "mappegrupper" });
    const fremdrift = el("p", { class: "fremdrift", role: "status" });

    // Nedtrekksliste: hvilken mappe nye bilder skal lastes opp til
    const mapper = ["images", ...data.prosjekter.map(prosjektMappe)];
    const malMappe = el("select", { "aria-label": "Mappe for nye bilder" },
      ...[...new Set(mapper)].map(m => el("option", { value: m }, mappeTittel(m))));

    grupper.replaceChildren(...grupperEtterMappe(bibliotek).map(([mappe, bilder]) =>
      el("div", { class: "mappegruppe" },
        el("h3", {}, "📁 " + mappeTittel(mappe) + " – " + bilder.length + (bilder.length === 1 ? " bilde" : " bilder")),
        el("div", { class: "bilderekke" }, ...bilder.map(b => {
          const steder = brukesI(b.sti);
          return el("div", { class: "bildekort" },
            el("img", { src: bildeUrl(b.sti), alt: "", loading: "lazy" }),
            el("div", { class: "filnavn", title: b.navn }, b.navn),
            el("div", { class: "filnavn" }, steder.length ? "Brukes: " + steder.join(", ") : "Ikke i bruk"),
            bildetekstFelt(b.sti),
            el("div", { class: "verktoy" },
              el("span"),
              el("button", { type: "button", class: "ikon slett", "aria-label": "Slett " + b.navn + " for godt",
                onclick: () => slettBilde(b) }, "🗑")));
        })))));

    return seksjon("Alle bilder",
      "Bildene er sortert i mapper: felles bilder i images/, og hvert prosjekt i sin egen mappe. " +
      "Nye bilder gjøres automatisk mindre (maks 2400 px), så siden laster raskt. Opplastede bilder lagres med en gang.",
      el("div", { class: "rad" },
        el("label", { class: "inline-etikett" }, "Last opp til:", malMappe),
        el("label", { class: "knapp" }, "+ Last opp bilder",
          el("input", { type: "file", accept: "image/*", multiple: true, hidden: true,
            onchange: async e => {
              await lastOpp([...e.target.files], fremdrift, malMappe.value);
              e.target.value = "";
              tegn();   // tegn alt på nytt så de nye bildene vises overalt
            } })),
        el("button", { type: "button", class: "knapp", onclick: () => ryddMapper(fremdrift) }, "Rydd: flytt prosjektbilder til egne mapper")),
      fremdrift,
      grupper);
  }

  // Bytter en bildesti overalt i innholdet (brukes når et bilde flyttes)
  function byttSti(gammel, ny) {
    const bytt = s => s === gammel ? ny : s;
    data.heroBilder = liste(data.heroBilder).map(bytt);
    data.karusell = liste(data.karusell).map(bytt);
    data.prosjekter.forEach(p => { p.bilde = bytt(p.bilde); p.bilder = liste(p.bilder).map(bytt); });
    if (data.bildetekster[gammel]) { data.bildetekster[ny] = data.bildetekster[gammel]; delete data.bildetekster[gammel]; }
  }

  // Henter en fil fra GitHub som rå bytes (virker også for filer over 1 MB)
  async function hentRaa(sti) {
    const svar = await fetch("https://api.github.com/" + repoSti(sti) + "?ref=" + encodeURIComponent(okt.gren), {
      cache: "no-store",
      headers: { "Authorization": "Bearer " + okt.token, "Accept": "application/vnd.github.raw", "X-GitHub-Api-Version": "2022-11-28" }
    });
    if (!svar.ok) throw new Error("Klarte ikke å hente " + sti + " (feil " + svar.status + ")");
    return new Uint8Array(await svar.arrayBuffer());
  }

  /* RYDD OPP: flytter bilder fra images/ til prosjektmappene.
     Et bilde flyttes bare hvis det brukes av ett eneste prosjekt og ingen
     andre steder (forsiden, familiealbumet). Bilder som deles blir liggende.
     Rekkefølgen er trygg:
       1) kopier bildene til ny mappe
       2) lagre content.js med de nye stiene
       3) først da slettes de gamle kopiene
     Går noe galt underveis, slettes ingenting. */
  async function ryddMapper(fremdrift) {
    const flyttes = [];
    bibliotek.forEach(b => {
      if (b.mappe !== "images") return;
      const prosj = data.prosjekter.filter(p => p.bilde === b.sti || liste(p.bilder).includes(b.sti));
      const andreSteder = liste(data.heroBilder).includes(b.sti) || liste(data.karusell).includes(b.sti);
      if (prosj.length === 1 && !andreSteder) flyttes.push({ b, mappe: prosjektMappe(prosj[0]) });
    });
    if (!flyttes.length) {
      fremdrift.textContent = "Ingenting å rydde. Bildene i images/ brukes enten flere steder (f.eks. i familiealbumet) eller ikke av noe prosjekt.";
      return;
    }
    let tekst = "Flytte " + flyttes.length + " bilder til prosjektmappene?\n\nBilder som også brukes på forsiden eller i familiealbumet blir liggende i images/.";
    if (endret) tekst += "\n\nDine ulagrede endringer blir lagret samtidig.";
    if (!confirm(tekst)) return;

    const ferdige = [];
    try {
      for (const [i, { b, mappe }] of flyttes.entries()) {
        fremdrift.textContent = "Kopierer " + (i + 1) + " av " + flyttes.length + ": " + b.navn + " → " + mappe + "/ …";
        const bytes = await hentRaa(b.sti);
        const ext = (b.navn.split(".").pop() || "jpg").toLowerCase();
        const nySti = mappe + "/" + trygtNavn(b.navn, ext, mappe);
        const svar = await lagreFil(nySti, Base64.fraBytes(bytes), "Flyttet " + b.navn + " til " + mappe + "/");
        lokaleBilder[nySti] = URL.createObjectURL(new Blob([bytes]));
        bibliotek.push(lagBibliotekPost(nySti, svar.content.sha));
        byttSti(b.sti, nySti);
        ferdige.push(b);
      }
      fremdrift.textContent = "Lagrer innholdet med de nye plasseringene …";
      markerEndret();
      await lagre();
      if (endret) throw new Error("Lagringen feilet, så de gamle bildene er ikke slettet. Prøv «Lagre endringer» igjen.");

      for (const [i, b] of ferdige.entries()) {
        fremdrift.textContent = "Fjerner gamle kopier " + (i + 1) + " av " + ferdige.length + " …";
        await slettFil(b.sti, b.sha, "Fjernet gammel kopi av " + b.navn + " (flyttet til prosjektmappe)");
        bibliotek = bibliotek.filter(x => x !== b);
      }
      sorterBibliotek();
      tegn();
      settStatus("Ferdig! " + ferdige.length + " bilder er flyttet til prosjektmappene.", "ok");
    } catch (feil) {
      sorterBibliotek();
      tegn();
      settStatus("Oppryddingen stoppet: " + feil.message, "feil");
    }
  }

  // Sletter et bilde fra GitHub for godt
  async function slettBilde(b) {
    const steder = brukesI(b.sti);
    let tekst = "Slette «" + b.navn + "» for godt fra nettsiden?";
    if (steder.length) tekst += "\n\nBildet brukes i: " + steder.join(", ") + ".\nDet fjernes også derfra (husk å lagre etterpå).";
    if (!confirm(tekst)) return;
    try {
      settStatus("Sletter " + b.navn + " …");
      await slettFil(b.sti, b.sha, "Slettet bilde " + b.navn);
      bibliotek = bibliotek.filter(x => x !== b);
      if (data.bildetekster[b.sti]) { delete data.bildetekster[b.sti]; markerEndret(); }
      // Fjern bildet fra alle steder det ble brukt
      if (steder.length) {
        data.heroBilder = liste(data.heroBilder).filter(s => s !== b.sti);
        data.karusell = liste(data.karusell).filter(s => s !== b.sti);
        data.prosjekter.forEach(p => {
          if (p.bilde === b.sti) p.bilde = "";
          p.bilder = liste(p.bilder).filter(s => s !== b.sti);
        });
        markerEndret();
      } else if (!endret) settStatus("Bildet er slettet", "ok");
      tegn();
    } catch (feil) {
      settStatus(feil.message, "feil");
    }
  }

  // Bildevelgeren: vindu der man trykker på bilder for å velge dem.
  // valg = { flere: true/false, valgt: [stier], ferdig: funksjon(stier) }
  let velgerValg = null, valgte = [];
  function apneVelger(valg) {
    velgerValg = valg;
    valgte = [...(valg.valgt || [])];
    $("velgerTittel").textContent = valg.flere ? "Velg bilder" : "Velg bilde";
    $("velgerMappe").textContent = "Nye bilder lastes opp til " + (valg.mappe || "images") + "/";
    $("velgerOk").textContent = valg.flere ? "Legg til valgte" : "Bruk valgt bilde";
    tegnVelger();
    $("velger").hidden = false;
    $("velger").querySelector(".lukk").focus();
  }
  // Bildene vises gruppert per mappe, med prosjektets egen mappe øverst
  function tegnVelger() {
    $("velgerRutenett").replaceChildren(...grupperEtterMappe(bibliotek, velgerValg.mappe).flatMap(([mappe, bilder]) => [
      el("h3", { class: "velger-mappe" }, "📁 " + mappeTittel(mappe)),
      ...bilder.map(b =>
        el("button", { type: "button", class: "valgbart", "aria-pressed": String(valgte.includes(b.sti)),
          title: b.sti, "aria-label": b.navn,
          onclick: () => {
            if (valgte.includes(b.sti)) valgte = valgte.filter(s => s !== b.sti);
            else valgte = velgerValg.flere ? [...valgte, b.sti] : [b.sti];   // ett bilde om gangen hvis "flere" er false
            tegnVelger();
          } },
          el("img", { src: bildeUrl(b.sti), alt: "", loading: "lazy" })))]));
    if (!bibliotek.length) $("velgerRutenett").append(el("p", { class: "hjelp" }, "Ingen bilder ennå. Last opp noen!"));
  }
  function lukkVelger() { $("velger").hidden = true; velgerValg = null; }

  $("velgerOk").onclick = () => { const f = velgerValg.ferdig; const v = valgte; lukkVelger(); f(v); };
  $("velger").querySelector(".lukk").onclick = lukkVelger;
  $("velger").querySelector("[data-avbryt]").onclick = lukkVelger;
  $("velger").addEventListener("click", e => { if (e.target === $("velger")) lukkVelger(); });
  $("velgerOpplast").onchange = async e => {
    const fremdrift = el("p", { class: "fremdrift" });
    $("velgerRutenett").before(fremdrift);
    const nye = await lastOpp([...e.target.files], fremdrift, velgerValg.mappe || "images");
    e.target.value = "";
    // Nyopplastede bilder blir valgt automatisk
    valgte = velgerValg.flere ? [...valgte, ...nye] : (nye.length ? [nye[nye.length - 1]] : valgte);
    setTimeout(() => fremdrift.remove(), 4000);
    tegnVelger();
  };


  /* -------------------------------------------------------------------
     10. OPPLASTING AV BILDER
     Bildene gjøres mindre i nettleseren før opplasting (maks 2400 px på
     den lengste siden, JPG-kvalitet 85 %). Mobilbilder på 5–10 MB blir
     da ofte under 1 MB, og nettsiden laster mye raskere.
     ------------------------------------------------------------------- */
  const MAKS_PIKSLER = 2400;
  const KVALITET = 0.85;

  async function komprimer(fil) {
    // GIF (kan være animert) og SVG lastes opp uendret
    if (/gif|svg/.test(fil.type)) return { blob: fil, ext: fil.type.includes("svg") ? "svg" : "gif" };

    let bilde;
    try { bilde = await createImageBitmap(fil, { imageOrientation: "from-image" }); }   // snur mobilbilder riktig vei
    catch (_) { throw new Error("Kan ikke lese «" + fil.name + "». Bruk JPG eller PNG (iPhone: velg «Mest kompatibel» under Kamera → Formater)."); }

    const skala = Math.min(1, MAKS_PIKSLER / Math.max(bilde.width, bilde.height));
    const lerret = document.createElement("canvas");
    lerret.width = Math.round(bilde.width * skala);
    lerret.height = Math.round(bilde.height * skala);
    const ctx = lerret.getContext("2d");
    ctx.fillStyle = "#fff";                     // hvit bakgrunn hvis PNG har gjennomsiktighet
    ctx.fillRect(0, 0, lerret.width, lerret.height);
    ctx.drawImage(bilde, 0, 0, lerret.width, lerret.height);
    const blob = await new Promise(r => lerret.toBlob(r, "image/jpeg", KVALITET));

    // Var originalen allerede en liten JPG, beholder vi den
    if (fil.type === "image/jpeg" && skala === 1 && fil.size <= blob.size) return { blob: fil, ext: "jpg" };
    return { blob, ext: "jpg" };
  }

  // Lager et trygt filnavn: små bokstaver, æøå byttes, mellomrom blir bindestrek
  // mappe = hvor filen skal ligge (navnet må være unikt i den mappen)
  function trygtNavn(originalnavn, ext, mappe = "images") {
    const grunn = originalnavn.replace(/\.[^.]+$/, "").toLowerCase()
      .replace(/æ/g, "ae").replace(/ø/g, "o").replace(/å/g, "a")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "bilde";
    let navn = grunn + "." + ext, n = 2;
    while (bibliotek.some(b => b.sti === mappe + "/" + navn)) navn = grunn + "-" + (n++) + "." + ext;   // unngå like navn
    return navn;
  }

  // Laster opp flere filer etter hverandre. Returnerer stiene til de nye bildene.
  // mappe = "images" (felles) eller en prosjektmappe, f.eks. "images/sommerferien"
  async function lastOpp(filer, fremdriftEl, mappe = "images") {
    const nye = [], feil = [];
    for (let i = 0; i < filer.length; i++) {
      const fil = filer[i];
      fremdriftEl.textContent = "Laster opp " + (i + 1) + " av " + filer.length + ": " + fil.name + " …";
      try {
        const { blob, ext } = await komprimer(fil);
        const navn = trygtNavn(fil.name, ext, mappe), sti = mappe + "/" + navn;
        const b64 = Base64.fraBytes(new Uint8Array(await blob.arrayBuffer()));
        const svar = await lagreFil(sti, b64, "Lastet opp bilde " + sti);
        bibliotek.push(lagBibliotekPost(sti, svar.content.sha));
        lokaleBilder[sti] = URL.createObjectURL(blob);   // vis med en gang, uten å vente på GitHub
        nye.push(sti);
      } catch (f) {
        feil.push(f.message);
      }
    }
    fremdriftEl.textContent = feil.length
      ? "Ferdig med feil: " + feil.join(" ")
      : (nye.length === 1 ? "1 bilde lastet opp." : nye.length + " bilder lastet opp.");
    sorterBibliotek();
    return nye;
  }


  /* -------------------------------------------------------------------
     10b. VIDEO PÅ FORSIDEN
     Videoer lastes opp som de er (de gjøres ikke mindre i nettleseren).
     GitHub tar imot filer opptil 100 MB, men store videoer gjør forsiden
     treg på mobil. Derfor er grensen her 40 MB, med advarsel over 15 MB.
     ------------------------------------------------------------------- */
  const VIDEO_MAKS_MB = 40, VIDEO_ADVARSEL_MB = 15;

  function videoBoks() {
    const boks = el("div", { class: "video-boks" });
    const fremdrift = el("p", { class: "fremdrift", role: "status" });
    const tegnVideo = () => boks.replaceChildren(
      el("h3", {}, "Video (valgfritt)"),
      el("p", { class: "hjelp" },
        "Spilles av uten lyd, i loop, i stedet for bildene over. Bruk MP4, gjerne 10–30 sekunder og under " + VIDEO_ADVARSEL_MB +
        " MB. Er filen for stor, kan du gjøre den mindre gratis med HandBrake (forhåndsinnstillingen «Fast 1080p30»). " +
        "Bildene over vises fortsatt hvis videoen ikke kan spilles."),
      data.heroVideo
        ? el("div", { class: "video-forhand" },
            el("video", { src: bildeUrl(data.heroVideo), muted: true, loop: true, autoplay: true, playsInline: true }),
            el("div", { class: "filnavn" }, data.heroVideo.split("/").pop()))
        : el("p", { class: "hjelp" }, "Ingen video valgt – forsiden viser bildene."),
      el("div", { class: "rad" },
        el("label", { class: "knapp" }, data.heroVideo ? "Bytt video" : "+ Last opp video",
          el("input", { type: "file", accept: "video/mp4,video/webm", hidden: true,
            onchange: async e => {
              const fil = e.target.files[0];
              e.target.value = "";
              if (fil) { await lastOppVideo(fil, fremdrift); tegnVideo(); }
            } })),
        data.heroVideo
          ? el("button", { type: "button", class: "knapp fare",
              onclick: () => { data.heroVideo = ""; markerEndret(); tegnVideo(); } }, "Fjern video")
          : null),
      fremdrift);
    tegnVideo();
    return boks;
  }

  async function lastOppVideo(fil, fremdrift) {
    const mb = fil.size / 1048576;
    if (mb > VIDEO_MAKS_MB) {
      fremdrift.textContent = "Videoen er " + mb.toFixed(0) + " MB. Maks er " + VIDEO_MAKS_MB + " MB – gjør den mindre med HandBrake først.";
      return;
    }
    if (mb > VIDEO_ADVARSEL_MB &&
        !confirm("Videoen er " + mb.toFixed(0) + " MB. Store videoer gjør at forsiden laster tregt på mobil. Laste opp likevel?")) return;
    fremdrift.textContent = "Laster opp video (" + mb.toFixed(1) + " MB) … dette kan ta et minutt. Ikke lukk siden.";
    try {
      const ext = /\.webm$/i.test(fil.name) ? "webm" : "mp4";
      const grunn = lagSlug(fil.name.replace(/\.[^.]+$/, "")) || "video";
      const sti = "videos/" + grunn + "-" + Date.now().toString(36) + "." + ext;   // unikt navn
      const b64 = Base64.fraBytes(new Uint8Array(await fil.arrayBuffer()));
      await lagreFil(sti, b64, "Lastet opp video " + sti.split("/").pop());
      lokaleBilder[sti] = URL.createObjectURL(fil);    // forhåndsvisning med en gang
      data.heroVideo = sti;
      markerEndret();
      fremdrift.textContent = "Videoen er lastet opp. Trykk «Lagre endringer» for å vise den på forsiden.";
    } catch (f) {
      fremdrift.textContent = "Feil ved opplasting: " + f.message;
    }
  }


  /* -------------------------------------------------------------------
     11. LAGRE, LOGG UT OG BYTT PASSORD
     ------------------------------------------------------------------- */

  // Teksten øverst i content.js (forklaringen) – skrives med hver gang
  const TOPPTEKST = `/* =====================================================================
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
   prosjekter       Listen med prosjekter. Hvert prosjekt har:
                      navn        navnet i listen
                      bilde       hovedbildet (vises ved hover og øverst
                                  på prosjektsiden)
                      lenke       tom = egen prosjektside (prosjekt.html),
                                  eller en adresse til en annen nettside
                      undertittel f.eks. "Sommeren 2025"
                      tekst       avsnittene på prosjektsiden
                      bilder      fotoalbumet på prosjektsiden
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
`;

  async function lagre() {
    if (!endret) return;
    const knapp = $("lagreKnapp");
    knapp.disabled = true;
    settStatus("Lagrer …");
    try {
      const kode = TOPPTEKST + "const SITE = " + JSON.stringify(data, null, 2) + ";\n";
      const svar = await lagreFil("content.js", Base64.fraTekst(kode), "Oppdatert innhold (" + (okt.bruker || "redigering") + ")", innholdSha);
      innholdSha = svar.content.sha;    // ny versjon, så neste lagring ikke kræsjer
      endret = false;
      settStatus("Lagret! Vises på nettsiden om ca. 1 minutt.", "ok");
    } catch (feil) {
      knapp.disabled = false;
      settStatus(feil.message, "feil");
    }
  }
  $("lagreKnapp").onclick = lagre;

  // Ctrl+S / Cmd+S lagrer
  addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s" && data) { e.preventDefault(); lagre(); }
    if (e.key === "Escape" && !$("velger").hidden) lukkVelger();
  });

  // Advarsel hvis man prøver å lukke siden med ulagrede endringer
  addEventListener("beforeunload", e => { if (endret) { e.preventDefault(); e.returnValue = ""; } });

  $("loggUtKnapp").onclick = () => {
    if (endret && !confirm("Du har ulagrede endringer. Logge ut likevel?")) return;
    endret = false;
    Innlogging.loggUt();
    location.href = "../";
  };

  // Seksjon for å bytte brukernavn og passord
  function passordSeksjon() {
    const skjema = el("form", { class: "felter" },
      el("label", {}, "Nytt brukernavn", el("input", { name: "brukernavn", required: true, autocomplete: "username", value: okt.bruker || "" })),
      el("label", {}, "Nytt passord (minst 12 tegn)", el("input", { name: "passord", type: "password", required: true, minLength: 12, autocomplete: "new-password" })),
      el("label", {}, "Gjenta passordet", el("input", { name: "passord2", type: "password", required: true, minLength: 12, autocomplete: "new-password" })),
      el("div", { class: "bred" }, el("button", { type: "submit", class: "knapp" }, "Bytt brukernavn og passord")),
      el("p", { class: "melding bred", id: "passordMelding", role: "status" }));
    skjema.addEventListener("submit", async e => {
      e.preventDefault();
      const f = e.target;
      if (f.passord.value !== f.passord2.value) { melding("passordMelding", "Passordene er ikke like.", "feil"); return; }
      try {
        melding("passordMelding", "Lagrer …");
        await lagreNokkelfil(f.brukernavn.value, f.passord.value, "Byttet passord for redigering");
        okt.bruker = f.brukernavn.value.trim();
        Innlogging.lagreOkt(okt);
        f.passord.value = f.passord2.value = "";
        melding("passordMelding", "Byttet! Det nye passordet virker om ca. 1 minutt.", "ok");
      } catch (feil) {
        melding("passordMelding", feil.message, "feil");
      }
    });
    return seksjon("Innlogging", "Her kan du bytte brukernavn og passord. Det gamle slutter å virke.", skjema);
  }


  /* -------------------------------------------------------------------
     12. START
     ------------------------------------------------------------------- */
  start();
})();
