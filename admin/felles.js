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

    // Logger inn. rot = sti til nettsidens rotmappe ("" fra forsiden, "../" fra admin/)
    async loggInn(brukernavn, passord, rot) {
      if (!window.crypto || !crypto.subtle) {
        throw new Error("Innlogging krever en sikker forbindelse (https). Åpne siden via https://.");
      }
      // 1) Hent den krypterte nøkkelfilen
      const svar = await fetch(rot + "admin/nokkel.json?t=" + Date.now(), { cache: "no-store" });
      if (svar.status === 404) { const f = new Error("Ikke satt opp"); f.kode = "ikke-oppsett"; throw f; }
      if (!svar.ok) throw new Error("Klarte ikke å hente innloggingsfilen (feil " + svar.status + ").");
      const fil = await svar.json();

      // 2) Prøv å låse opp GitHub-nøkkelen med brukernavn og passord
      let token;
      try { token = await Krypto.dekrypter(fil, brukernavn, passord); }
      catch (_) { throw new Error("Feil brukernavn eller passord."); }

      // 3) Sjekk at nøkkelen fortsatt virker mot GitHub
      const okt = { token, eier: fil.eier, repo: fil.repo, gren: fil.gren || "main", bruker: brukernavn.trim() };
      await github(okt, "repos/" + okt.eier + "/" + okt.repo);

      // 4) Husk innloggingen til fanen lukkes
      this.lagreOkt(okt);
      return okt;
    }
  };

  // Gjør verktøyene tilgjengelige for de andre skriptene
  window.Base64 = Base64;
  window.Krypto = Krypto;
  window.GitHub = github;
  window.Innlogging = Innlogging;
})();
