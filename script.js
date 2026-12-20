const $=id=>document.getElementById(id);
const linjer=(el,arr)=>{el.innerHTML="";arr.forEach((t,i)=>{if(i)el.append(document.createElement("br"));el.append(t)})};
document.title=SITE.navn;

/* Fyll inn tekst fra content.js */
$("logo").textContent=SITE.navn;$("loaderLogo").textContent=SITE.navn;
$("fotLogo").textContent=SITE.navn;$("kopiNavn").textContent=SITE.navn;
linjer($("heroTekst"),SITE.heroTekst);
linjer($("prosjekterTittel"),SITE.prosjekterTittel);
linjer($("karusellTittel"),SITE.karusellTittel);
linjer($("omTittel"),SITE.omTittel);
linjer($("fotUnder"),SITE.fotUndertittel);
SITE.omTekst.forEach(t=>{const p=document.createElement("p");p.textContent=t;$("omTekst").append(p)});
$("aar").textContent=new Date().getFullYear();
$("insta").href=SITE.instagram;$("insta").textContent=SITE.folgOss;
$("personvern").href=SITE.personvern;
$("epost").href="mailto:"+SITE.epost;$("epost").textContent=SITE.epost;
$("kontaktboks").href="mailto:"+SITE.epost;
const rep=(t,n)=>(t+" • ").repeat(n);
$("band").textContent=rep(SITE.band,10)+rep(SITE.band,10);
$("kontaktBand").textContent=rep(SITE.kontaktBand,8);
$("sirkelTekst").textContent=(SITE.kontaktBand+" • ").repeat(2);

/* Hero-bilder som bytter */
const hb=$("heroBilder");
SITE.heroBilder.forEach(s=>{const i=new Image();i.src=s;i.alt="";i.onerror=()=>i.remove();hb.append(i)});
let h=0;const bytt=()=>{const a=hb.children;if(!a.length)return;[...a].forEach(x=>x.classList.remove("synlig"));a[h%a.length].classList.add("synlig");h++};
bytt();setInterval(bytt,5000);

/* Prosjektliste med bilde ved hover */
const prev=$("forhandsvisning");
SITE.prosjekter.forEach(p=>{
  const li=document.createElement("li"),a=document.createElement("a");
  a.href=p.lenke;a.textContent=p.navn;
  if(p.bilde){
    a.addEventListener("mouseenter",()=>{prev.src=p.bilde;prev.hidden=false});
    a.addEventListener("mouseleave",()=>prev.hidden=true);
    a.addEventListener("mousemove",e=>{prev.style.left=e.clientX+"px";prev.style.top=e.clientY+"px"});
  }
  li.append(a);$("prosjektListe").append(li);
});

/* Effekter fra content.js */
if(SITE.karusellStabel)document.body.classList.add("stabel");
if(SITE.heroStaarStille)document.body.classList.add("hero-stille");

/* Bildekarusell */
SITE.karusell.forEach(src=>{
  const f=document.createElement("figure"),i=document.createElement("img");
  i.src=src;i.alt="";i.loading="lazy";i.onerror=()=>i.remove();
  f.style.setProperty("--i",$("karusell").children.length);f.append(i);$("karusell").append(f);
});

/* Logoen: starter midt på skjermen i full bredde (samme sted som lasteskjermen),
   og glir gradvis opp til hjørnet og blir mindre når du scroller */
const logo=$("logo"),pad=()=>parseFloat(getComputedStyle(logo).left);
let full=1,liten=1,bandH=0,hFull=0,senter=0,sistW=0;
function mål(){
  const bredde=document.documentElement.clientWidth;      // uten rullefelt
  logo.style.transform="none";
  logo.style.fontSize="100px";                            // alltid mål ved 100px
  const r=logo.getBoundingClientRect();
  const maal=bredde-pad()*2;
  const fs=100*maal/r.width;
  logo.style.fontSize=fs+"px";
  hFull=r.height*fs/100;
  full=maal;
  liten=Math.min(Math.max(170,bredde*.2),300);
  bandH=$("bandboks").offsetHeight;
  sistW=bredde;
  document.documentElement.style.setProperty("--logo-fs",fs+"px");   // lasteskjermen bruker samme størrelse
  plasser();
  document.body.classList.add("fit");
}
function plasser(){
  senter=(innerHeight-hFull)/2;
  document.documentElement.style.setProperty("--logo-top",senter+"px"); // lasteskjermen bruker samme sted
  oppdater();
}
function oppdater(){
  const p=Math.min(1,scrollY/(innerHeight*.75)),e=p*p*(3-2*p);
  const slutt=16+bandH;
  logo.style.top=(senter+(slutt-senter)*e)+"px";
  const pc=Math.min(1,scrollY/(innerHeight*.35));           // hvit -> rød i begynnelsen av scrollingen
  logo.style.color="rgb(255,"+Math.round(255-218*pc)+","+Math.round(255*(1-pc))+")";
  logo.style.transform="scale("+(1+(liten/full-1)*e)+")";
}
addEventListener("scroll",oppdater,{passive:true});
addEventListener("resize",()=>{document.documentElement.clientWidth!==sistW?mål():plasser()});
(document.fonts?document.fonts.ready:Promise.resolve()).then(mål);

/* Meny */
const knapp=$("menyknapp"),meny=$("meny");
function veksle(vis){meny.hidden=!vis;knapp.setAttribute("aria-expanded",vis);document.body.classList.toggle("meny-apen",vis)}
knapp.onclick=()=>veksle(meny.hidden);
meny.querySelectorAll("a").forEach(a=>a.onclick=()=>veksle(false));
addEventListener("keydown",e=>{if(e.key==="Escape")veksle(false)});

/* Rød prikk */
const prikk=$("prikk");let px=0,py=0,mx=0,my=0;
addEventListener("mousemove",e=>{mx=e.clientX;my=e.clientY;prikk.style.opacity=1});
(function f(){px+=(mx-px)*.18;py+=(my-py)*.18;prikk.style.transform=`translate(${px}px,${py}px)`;requestAnimationFrame(f)})();

addEventListener("load",()=>{mål();setTimeout(()=>document.body.classList.add("klar"),700)});
