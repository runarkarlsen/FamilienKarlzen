/* =====================================================================
   ADMIN/FELLES.JS – kryptering og innlogging
   ---------------------------------------------------------------------
   Brukes både av nettsiden (Logg inn i menyen) og redigeringssiden.

   HVORDAN INNLOGGINGEN VIRKER
   Nettsiden ligger på GitHub Pages, som bare kan vise filer. Den har
   ingen server som kan sjekke passord. For å kunne lagre endringer
   bruker redigeringssiden en "GitHub-nøkkel" (et token) som får lov
   til å skrive til akkurat ditt repo.

   Nøkkelen må aldri ligge åpent på nettsiden. Derfor krypteres den med
   brukernavnet og passordet ditt og lagres i filen admin/nokkel.json:

     brukernavn + passord ──PBKDF2 (600 000 runder)──► krypteringsnøkkel
     GitHub-token ──AES-GCM med krypteringsnøkkelen──► uleselig tekst

   Når du logger inn, prøver vi å låse opp nøkkelen med det du skrev.
   Er brukernavn eller passord feil, går det ikke å låse opp.
   De 600 000 rundene gjør det tregt å gjette passord, men bruk likevel
   et langt passord (gjerne 4–5 ord), siden filen er offentlig.

   Den opplåste nøkkelen lagres bare i sessionStorage, som tømmes når
   fanen lukkes. Trykk alltid "Logg ut" på en maskin du deler med andre.

   FLERE BRUKERE (versjon 2 av nokkel.json)
   Hver bruker har sin egen kryptert kopi av den samme GitHub-nøkkelen,
   låst med sin egen e-post + passord:

     { versjon: 2, eier, repo, gren,
       brukere: [ { id, navn, epostHint, rolle, salt, iv, data,
                    gjenoppretting: { salt, iv, data } }, … ] }

   - id er en "fingeravtrykk"-kode (SHA-256) av e-posten, så e-postene
     ikke står i klartekst i den offentlige filen. epostHint er f.eks.
     "r***@gmail.com", så administrator ser hvem som er hvem.
   - gjenoppretting er en ekstra kopi låst med e-post + gjenopprettingskode.
     Den brukes når man har glemt passordet (det finnes ingen server som
     kan sende e-post, så koden er "reservenøkkelen").
   - rolle: "admin" kan legge til og fjerne brukere, "redaktor" kan endre
     innhold. (Alle bruker samme GitHub-nøkkel i bunnen – rollene styrer
     hva redigeringssiden viser.)

   Den gamle utgaven (én bruker, uten "brukere") virker fortsatt, og
   redigeringssiden tilbyr å oppgradere den.
   ===================================================================== */

(function () {

  /* -------------------------------------------------------------------
     BASE64 – gjør binære data om til vanlig tekst og tilbake.
     Trengs fordi JSON-filer og GitHub sitt API bare tar imot tekst.
     ------------------------------------------------------------------- */
  const Base64 = {
    // Bytes (Uint8Array) → base64-tekst. Deles i biter så store bilder ikke krasjer.
    fraBytes(bytes) {
      let s = "";
      for (let i = 0; i < bytes.length; i += 0x8000) {
        s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      }
      return btoa(s);
    },
    // base64-tekst → bytes
    tilBytes(b64) {
      const s = atob(b64.replace(/\s/g, ""));   // GitHub legger inn linjeskift – de fjernes
      const bytes = new Uint8Array(s.length);
      for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
      return bytes;
    },
    // Vanlig tekst (med æøå) → base64
    fraTekst(tekst) { return this.fraBytes(new TextEncoder().encode(tekst)); },
    // base64 → vanlig tekst (med æøå)
    tilTekst(b64) { return new TextDecoder().decode(this.tilBytes(b64)); }
  };


  /* -------------------------------------------------------------------
     KRYPTO – bruker nettleserens innebygde kryptering (Web Crypto API)
     ------------------------------------------------------------------- */
  const RUNDER = 600000;   // antall PBKDF2-runder (anbefalt nivå i 2025/2026)

  const Krypto = {
    // Lager en AES-nøkkel av brukernavn + passord + salt.
    // Salt er tilfeldige bytes som gjør at like passord gir ulike nøkler.
    async lagNokkel(brukernavn, passord, salt) {
      const tekst = brukernavn.trim().toLowerCase() + ":" + passord;   // brukernavn skiller ikke store/små bokstaver
      const grunn = await crypto.subtle.importKey(
        "raw", new TextEncoder().encode(tekst), "PBKDF2", false, ["deriveKey"]);
      return crypto.subtle.deriveKey(
        { name: "PBKDF2", salt, iterations: RUNDER, hash: "SHA-256" },
        grunn,
        { name: "AES-GCM", length: 256 },
        false, ["encrypt", "decrypt"]);
    },

    // Krypterer en tekst. Returnerer salt, iv og data som base64.
    async krypter(tekst, brukernavn, passord) {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const iv = crypto.getRandomValues(new Uint8Array(12));   // iv = "startverdi", ny hver gang
      const nokkel = await this.lagNokkel(brukernavn, passord, salt);
      const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, nokkel, new TextEncoder().encode(tekst));
      return { salt: Base64.fraBytes(salt), iv: Base64.fraBytes(iv), data: Base64.fraBytes(new Uint8Array(data)) };
    },

    // Dekrypterer. Feil brukernavn/passord gir en feil (AES-GCM oppdager det).
    async dekrypter(obj, brukernavn, passord) {
      const nokkel = await this.lagNokkel(brukernavn, passord, Base64.tilBytes(obj.salt));
      const data = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: Base64.tilBytes(obj.iv) }, nokkel, Base64.tilBytes(obj.data));
      return new TextDecoder().decode(data);
    }
  };


  /* -------------------------------------------------------------------
     GITHUB – liten hjelper for å snakke med GitHub sitt API
     okt = { token, eier, repo, gren }
     ------------------------------------------------------------------- */
  async function github(okt, sti, valg = {}) {
    const svar = await fetch("https://api.github.com/" + sti, {
      ...valg,
      cache: "no-store",
      headers: {
        "Authorization": "Bearer " + okt.token,
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        ...(valg.headers || {})
      }
    });
    if (!svar.ok) {
      let tekst = "";
      try { tekst = (await svar.json()).message || ""; } catch (_) {}
      const feil = new Error(oversettFeil(svar.status, tekst));
      feil.status = svar.status;
      throw feil;
    }
    return svar.status === 204 ? null : svar.json();
  }

  // Gjør GitHub sine engelske feilmeldinger forståelige
  function oversettFeil(status, tekst) {
    if (status === 401) return "GitHub-nøkkelen er ugyldig eller utløpt. Lag en ny nøkkel og kjør oppsettet på nytt.";
    if (status === 403) return "GitHub-nøkkelen har ikke lov til dette. Sjekk at den har «Contents: Read and write» for repoet.";
    if (status === 404) return "Fant ikke repoet eller filen på GitHub. Sjekk eier og repo-navn.";
    if (status === 409) return "Noen andre lagret samtidig. Last siden på nytt og prøv igjen.";
    if (status === 422) return "GitHub avviste endringen: " + tekst;
    return "GitHub svarte med feil " + status + (tekst ? ": " + tekst : "");
  }


  /* -------------------------------------------------------------------
     BRUKERE: e-post-fingeravtrykk, hint og gjenopprettingskoder
     ------------------------------------------------------------------- */
  const Brukere = {
    // E-post → SHA-256-kode (64 tegn). Samme e-post gir alltid samme kode.
    async id(epost) {
      const tekst = "familienkarlsen:" + epost.trim().toLowerCase();
      const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(tekst));
      return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, "0")).join("");
    },
    // "runar@gmail.com" → "r***@gmail.com"
    hint(epost) {
      const [navn, domene] = epost.trim().toLowerCase().split("@");
      return (navn ? navn[0] : "") + "***@" + (domene || "");
    },
    // Gyldig e-post? (enkel sjekk)
    erEpost: e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim()),
    // Lager en tilfeldig kode, f.eks. "K7QF-2M9X-HT4P-W3ZA" (80 bit tilfeldighet).
    // Bokstaver som ligner hverandre (0/O, 1/I/L) er tatt bort.
    lagKode(grupper = 4) {
      const tegn = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
      const tilfeldig = crypto.getRandomValues(new Uint8Array(grupper * 4));
      const k = [...tilfeldig].map(b => tegn[b % tegn.length]).join("");
      return k.match(/.{4}/g).join("-");
    },
    // Lager et midlertidig passord, f.eks. "Hm4k-Pq7w-Zt2x".
    // Bindestrekene er spesialtegn. Vi lager nye til passordet oppfyller kravene.
    lagPassord() {
      const tegn = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
      let pw;
      do {
        const t = crypto.getRandomValues(new Uint8Array(12));
        pw = [...t].map(b => tegn[b % tegn.length]).join("").match(/.{4}/g).join("-");
      } while (this.passordFeil(pw).length);
      return pw;
    },

    /* PASSORDKRAV
       Minst 8 tegn, minst én stor bokstav, minst én liten bokstav og minst
       ett spesialtegn (alt som ikke er bokstav eller tall, f.eks. ! ? - # @).
       KRAV brukes både til å sjekke og til å vise listen med haker. */
    KRAV: [
      { tekst: "Minst 8 tegn",         ok: p => p.length >= 8 },
      { tekst: "Stor bokstav (A–Å)",   ok: p => /[A-ZÆØÅ]/.test(p) },
      { tekst: "Liten bokstav (a–å)",  ok: p => /[a-zæøå]/.test(p) },
      { tekst: "Spesialtegn (! ? - # @ …)", ok: p => /[^A-Za-zÆØÅæøå0-9]/.test(p) }
    ],
    // Returnerer en liste med kravene som IKKE er oppfylt (tom liste = godkjent)
    passordFeil(p) { return this.KRAV.filter(k => !k.ok(p || "")).map(k => k.tekst); },
    // Fjerner mellomrom og bindestreker, store bokstaver: "k7qf 2m9x…" → "K7QF2M9X…"
    rensKode: k => k.toUpperCase().replace(/[^A-Z0-9]/g, ""),

    // Lager en ferdig brukeroppføring for nokkel.json
    // maaBytte = true betyr at passordet er midlertidig (laget av en administrator),
    // og at brukeren må velge et nytt første gang hun/han logger inn.
    async lagPost(token, { navn, epost, rolle, passord, kode, maaBytte = false }) {
      return {
        id: await this.id(epost),
        navn: navn.trim(),
        epostHint: this.hint(epost),
        rolle: rolle || "redaktor",
        ...(await Krypto.krypter(token, epost, passord)),
        gjenoppretting: await Krypto.krypter(token, epost, "kode:" + this.rensKode(kode)),
        maaBytte: !!maaBytte,
        oppdatert: new Date().toISOString()
      };
    }
  };


  /* -------------------------------------------------------------------
     INNLOGGING
     ------------------------------------------------------------------- */
  const OKT_NOKKEL = "fk-okt";   // navnet i sessionStorage

  const Innlogging = {
    // Henter innloggingen som er lagret i denne fanen, eller null
    hentOkt() {
      try { return JSON.parse(sessionStorage.getItem(OKT_NOKKEL)); } catch (_) { return null; }
    },
    lagreOkt(okt) { sessionStorage.setItem(OKT_NOKKEL, JSON.stringify(okt)); },
    loggUt() { sessionStorage.removeItem(OKT_NOKKEL); },

    // Henter nokkel.json fra nettsiden. rot = "" fra forsiden, "../" fra admin/
    async hentFil(rot) {
      if (!window.crypto || !crypto.subtle) {
        throw new Error("Innlogging krever en sikker forbindelse (https). Åpne siden via https://.");
      }
      const svar = await fetch(rot + "admin/nokkel.json?t=" + Date.now(), { cache: "no-store" });
      if (svar.status === 404) { const f = new Error("Ikke satt opp"); f.kode = "ikke-oppsett"; throw f; }
      if (!svar.ok) throw new Error("Klarte ikke å hente innloggingsfilen (feil " + svar.status + ").");
      return svar.json();
    },

    // Logger inn med e-post og passord.
    // (Med gammel nokkel.json fungerer det gamle brukernavnet i e-postfeltet.)
    async loggInn(epost, passord, rot) {
      const fil = await this.hentFil(rot);
      const FEIL = "Feil e-post eller passord.";
      let token, okt;

      if (Array.isArray(fil.brukere)) {
        // Ny utgave: finn brukeren med fingeravtrykket til e-posten
        const id = await Brukere.id(epost);
        const bruker = fil.brukere.find(b => b.id === id);
        if (!bruker) throw new Error(FEIL);
        try { token = await Krypto.dekrypter(bruker, epost, passord); }
        catch (_) { throw new Error(FEIL); }
        okt = { token, eier: fil.eier, repo: fil.repo, gren: fil.gren || "main",
                bruker: bruker.navn, id, epost: epost.trim().toLowerCase(), rolle: bruker.rolle || "redaktor",
                maaBytte: !!bruker.maaBytte };      // midlertidig passord → må velge nytt
      } else {
        // Gammel utgave (én bruker): e-postfeltet inneholder brukernavnet
        try { token = await Krypto.dekrypter(fil, epost, passord); }
        catch (_) { throw new Error(FEIL); }
        okt = { token, eier: fil.eier, repo: fil.repo, gren: fil.gren || "main",
                bruker: epost.trim(), rolle: "admin", gammel: true };
      }

      // Sjekk at nøkkelen fortsatt virker mot GitHub, og husk innloggingen
      await github(okt, "repos/" + okt.eier + "/" + okt.repo);
      this.lagreOkt(okt);
      return okt;
    },

    // Glemt passord: lås opp med e-post + gjenopprettingskode.
    // Returnerer innloggingen og hele nokkel.json (redigeringssiden lagrer nytt passord).
    async lasOppMedKode(epost, kode, rot) {
      const fil = await this.hentFil(rot);
      const FEIL = "Feil e-post eller gjenopprettingskode.";
      if (!Array.isArray(fil.brukere)) throw new Error("Gjenopprettingskoder finnes bare etter oppgradering til flere brukere.");
      const id = await Brukere.id(epost);
      const bruker = fil.brukere.find(b => b.id === id);
      if (!bruker || !bruker.gjenoppretting) throw new Error(FEIL);
      let token;
      try { token = await Krypto.dekrypter(bruker.gjenoppretting, epost, "kode:" + Brukere.rensKode(kode)); }
      catch (_) { throw new Error(FEIL); }
      const okt = { token, eier: fil.eier, repo: fil.repo, gren: fil.gren || "main",
                    bruker: bruker.navn, id, epost: epost.trim().toLowerCase(), rolle: bruker.rolle || "redaktor" };
      await github(okt, "repos/" + okt.eier + "/" + okt.repo);
      return okt;
    }
  };

  // Gjør verktøyene tilgjengelige for de andre skriptene
  window.Base64 = Base64;
  window.Krypto = Krypto;
  window.GitHub = github;
  window.Innlogging = Innlogging;
  window.Brukere = Brukere;
})();
