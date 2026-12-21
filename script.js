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

/* Prosjektliste: tekst blir kontur ved hover, og bildet følger musa med rammer som henger etter */
const fh=$("forhandsvisning"),hoved=fh.querySelector(".hoved"),
      lag=[hoved,fh.querySelector(".sp1"),fh.querySelector(".sp2"),fh.querySelector(".sp3")],
      fart=[.28,.17,.11,.07];                    // lavere tall = henger mer etter
const pos=lag.map(()=>({x:0,y:0}));
let cx=0,cy=0,vis=false;
const OFFSET_X=22,OFFSET_Y=20;                   // bildet ligger oppe til høyre for pekeren
addEventListener("mousemove",e=>{cx=e.clientX;cy=e.clientY});
function maal(){return{x:cx+OFFSET_X,y:cy-hoved.offsetHeight-OFFSET_Y}}
function visBilde(src,e){
  cx=e.clientX;cy=e.clientY;
  hoved.src=src;lag.slice(1).forEach(l=>l.style.backgroundImage="url('"+src+"')");
  const m=maal();
  pos.forEach((p,i)=>{p.x=m.x+i*70;p.y=m.y+i*55});   // rammene starter litt unna og trekkes inn mot bildet
  fh.classList.add("synlig");vis=true;
}
function skjulBilde(){fh.classList.remove("synlig");vis=false}
(function f(){
  if(vis){
    const m=maal();
    pos.forEach((p,i)=>{const t=i?pos[i-1]:m;p.x+=(t.x-p.x)*fart[i];p.y+=(t.y-p.y)*fart[i];
      lag[i].style.transform="translate("+p.x+"px,"+p.y+"px)"});
  }
  requestAnimationFrame(f);
})();
SITE.prosjekter.forEach(p=>{
  const li=document.createElement("li"),a=document.createElement("a");
  a.href=p.lenke;a.textContent=p.navn;a.dataset.text=p.navn;
  if(p.bilde){
    a.addEventListener("mouseenter",e=>visBilde(p.bilde,e));
    a.addEventListener("mouseleave",skjulBilde);
  }
  li.append(a);$("prosjektListe").append(li);
});

/* Bildekarusell: glir sakte mot venstre, klikk åpner bildet stort */
const lys=$("lysboks"),lysBilde=$("lysBilde");let naa=0;
const antall=SITE.karusell.length;
function apne(n){naa=n;lysBilde.src=SITE.karusell[naa];lys.hidden=false;document.body.classList.add("lys-apen");lys.querySelector(".lukk").focus()}
function lukk(){lys.hidden=true;document.body.classList.remove("lys-apen")}
function bla(d){naa=(naa+d+antall)%antall;lysBilde.src=SITE.karusell[naa]}
lys.addEventListener("click",e=>{
  if(e.target===lys||e.target.classList.contains("lukk"))lukk();
  else if(e.target.classList.contains("forrige"))bla(-1);
  else if(e.target.classList.contains("neste"))bla(1);
});
if(antall){
  const spor=document.createElement("div");spor.className="kar-spor";
  const bildebredde=Math.min(innerWidth*.62,380)+16;
  const gjenta=Math.max(1,Math.ceil(innerWidth*1.2/(antall*bildebredde)));   // nok bilder til å fylle skjermen
  const lagSett=klon=>{for(let r=0;r<gjenta;r++)SITE.karusell.forEach((src,n)=>{
    const f=document.createElement("figure"),k=document.createElement("button"),i=new Image();
    k.type="button";k.setAttribute("aria-label","Åpne bilde "+(n+1)+" stort");
    if(klon){f.setAttribute("aria-hidden","true");k.tabIndex=-1}
    i.src=src;i.alt="";i.loading="lazy";i.onerror=()=>i.remove();
    k.onclick=()=>apne(n);k.append(i);f.append(k);spor.append(f);
  })};
  lagSett(false);lagSett(true);
  spor.style.setProperty("--tid",Math.max(30,antall*gjenta*7)+"s");           // lavere tall = raskere
  $("karusell").append(spor);
}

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
addEventListener("keydown",e=>{
  if(e.key==="Escape"){veksle(false);lukk()}
  if(!lys.hidden){if(e.key==="ArrowLeft")bla(-1);if(e.key==="ArrowRight")bla(1)}
});

/* Rød prikk */
const prikk=$("prikk");let px=0,py=0,mx=0,my=0;
addEventListener("mousemove",e=>{mx=e.clientX;my=e.clientY;prikk.style.opacity=1});
(function f(){px+=(mx-px)*.18;py+=(my-py)*.18;prikk.style.transform=`translate(${px}px,${py}px)`;requestAnimationFrame(f)})();

addEventListener("load",()=>{mål();setTimeout(()=>document.body.classList.add("klar"),700)});
