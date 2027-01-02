// Cloudflare Pages serves /name.html at /name. Keep links absolute in the app.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname } from "node:path";
const read = path => readFileSync(path, "utf8").replace(/^\uFEFF/, "");
const json = path => JSON.parse(read(path));
const save = (path, value) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, value);
};
const base = "https://wiredupstudio.pages.dev";
const packs = json("src/asset-packs.json");
const rows = json("src/asset-inventory.json");
const workshop = packs.filter(p => p.workshopModels);
const total = Object.values(rows).reduce((n, list) => n + list.length, 0).toLocaleString("en-US");
const template = read("dist/index.html").replace(/<meta\s+(?:name="description"|property="og:[^"]+")[^>]+>|<title>.*?<\/title>/g, "");
const esc = value => String(value).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const link = (url, label) => '<a href="'+esc(url)+'">'+esc(label)+'</a>';
const route = p => '/asset-packs/'+p.slug;
const cover = p => p.workshopModels ? '/workshop/Art/'+p.slug+'/Course.jpg' : '/pack-images/'+p.slug+'/cover.webp';
const cards = list => '<ul>'+list.map(p => '<li>'+link(route(p),p.title)+' — '+esc(p.summary)+'</li>').join("")+'</ul>';
const origin = {"@type":"Organization",name:"Wired Up Studios",url:base+"/","@id":base+"/#studio"};
const site = {"@type":"WebSite",name:origin.name,url:origin.url,publisher:origin,"@id":base+"/#website"};
const routes = new Set();
const titles = new Set();
const enabled = existsSync("dist/workshop/index.html");
const nav = '<nav>' + [["/","Wired Up"],["/asset-packs","Asset library"],["/mini-golf-assets","Mini golf"],["/game-vfx","FX Lab"],["/game-sound-effects","Sounds"]].map(x=>link(...x)).join('')+'</nav>';
const style = '<style>.catalog-html{font:17px/1.6 system-ui,sans-serif;max-width:1080px;margin:auto;padding:5vw;overflow-wrap:anywhere}.catalog-html a{color:inherit;text-decoration:underline}.catalog-html img,.catalog-html video{width:100%;max-width:720px;height:auto;border-radius:12px}.catalog-html h1{font-size:clamp(2rem,5vw,4rem);line-height:1.1}.catalog-html li{margin-bottom:.45em}.catalog-html ul{padding-left:1.3em}.catalog-html section{border-top:1px solid #929292;padding:1em 0}.catalog-html .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:1.5rem}.catalog-html h2{margin-top:2em}</style>';
const skin = `<style>
.catalog-html{font:16px/1.6 Inter,Arial,sans-serif;width:92%;max-width:1280px;padding:0 0 6rem}
.catalog-html nav{display:flex;gap:clamp(.75rem,3vw,2rem);flex-wrap:wrap;align-items:center;padding:1.5rem 0;border-bottom:1px solid var(--rule,#999);font-weight:700}
.catalog-html a{color:var(--accent,#292afe);text-decoration:none}
.catalog-html a:hover{text-decoration:underline;text-underline-offset:.22em}
.catalog-html nav a:first-child{margin-right:auto;text-transform:uppercase;font:900 22px Archivo,Arial,sans-serif;letter-spacing:-.04em;color:inherit}
.catalog-html nav a:first-child:before{content:"";background:var(--accent,#292afe);display:inline-block;vertical-align:middle;margin-right:.5rem;width:18px;height:30px;clip-path:polygon(94% 0,0 56%,38% 56%,8% 100%,100% 37%,61% 37%)}
.catalog-html video{display:block;aspect-ratio:16/9;background:#141618}
.catalog-html h1{font-weight:880;font-size:clamp(2.2rem,5vw,4.75rem);line-height:1.03;letter-spacing:-.055em;margin:clamp(2rem,6vw,5rem) 0 1.2rem;max-width:17ch}
.catalog-html>p{font-size:clamp(1rem,1.5vw,1.18rem);max-width:68ch;margin:1rem 0 2rem}
.catalog-html section{margin:2.5rem 0;border-color:var(--rule,#999)}
.catalog-html .grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,315px),1fr));gap:2rem 1.4rem;margin-top:1.5rem}
.catalog-html h2{font-weight:800;letter-spacing:-.04em;font-size:clamp(1.6rem,3vw,2.5rem);margin:.8rem 0}
.catalog-html h3{font-weight:750;font-size:1.2rem;letter-spacing:-.025em;margin-bottom:.7rem}
.catalog-html .grid p{font-size:.91rem;margin-top:.7rem}
.catalog-html .kit img{aspect-ratio:4/3;margin-bottom:.6rem;display:block}
.catalog-html .kit{font-weight:700}
.catalog-html .sound{display:grid;gap:1rem;align-items:center;grid-template-columns:1fr 1.5fr 1fr;padding:1rem 0;border-bottom:1px solid var(--rule,#999)}
.catalog-html .sound[hidden]{display:none}
.catalog-html .sound span,.catalog-html output{color:var(--accent,#292afe);font:14px var(--font-mono,monospace)}
.catalog-html audio{width:100%;height:36px}
.catalog-html input{display:block;border:1px solid var(--control-border,#999);padding:1rem;width:100%;max-width:680px;border-radius:10px;margin:.8rem 0}
@media(max-width:640px){.catalog-html nav{font-size:.83rem}.catalog-html nav a:first-child{width:100%}.catalog-html .sound{grid-template-columns:1fr;gap:.5rem}}
</style>`;
function head(path,title,description,image,type="CollectionPage",extra={}) {
  if (routes.has(path)||titles.has(title)) throw Error("Duplicate "+path);
  routes.add(path); titles.add(title);
  const url = base+path;
  if (image && !existsSync('dist'+image)) throw Error("Missing "+image);
  const crumbs = [['/','Wired Up Studios']];
  if(path.startsWith('/asset-packs/')) crumbs.push(['/asset-packs','Asset library']);
  if(path !== '/') crumbs.push([path,title]);
  const schema = {'@context':'https://schema.org','@graph':[site,
    {'@type':type,name:title,url,description,isPartOf:{'@id':site['@id']},publisher:origin,
     ...(image?{image:base+image}:{}),...extra},
    {'@type':'BreadcrumbList',itemListElement:crumbs.map(([u,n],i)=>({'@type':'ListItem',position:i+1,item:base+u,name:n}))}]};
  const full = esc(title+(path==='/'?'':' | Wired Up Studios'));
  return '<title>'+full+'</title><link rel="canonical" href="'+url+'"><meta name="description" content="'+esc(description)+'">'+
    '<meta property="og:title" content="'+full+'"><meta property="og:type" content="website"><meta property="og:url" content="'+url+'">'+
    '<meta property="og:description" content="'+esc(description)+'">'+(image?'<meta property="og:image" content="'+base+image+'"><meta name="twitter:card" content="summary_large_image">':'')+
    '<script type="application/ld+json">'+JSON.stringify(schema).replaceAll('<','\\u003c')+'</script>';
}
function page(path,title,desc,body,image,staticOnly=false,extra={}) {
  const meta = head(path,title,desc,image,path.startsWith('/asset-packs/')?'CreativeWork':path==='/'?'WebPage':'CollectionPage',extra);
  let html = template.replace('</head>',()=>style+skin+meta+'</head>').replace('<div id="root"></div>',()=>'<div id="root"><main class="catalog-html">'+nav+'<h1>'+esc(title)+'</h1><p>'+esc(desc)+'</p>'+body+'</main></div>');
  if(staticOnly) html=html.replace(/<script type="module"[^>]*><\/script>/g,'');
  save(path==='/'?'dist/index.html':'dist'+path+'.html',html);
}
page('/','Wired Up Studios | Games, mods and 3D assets','Independent games, Minecraft mods and 3D assets for game developers. Browse '+packs.length+' asset packs, explore Tiny Fairways and preview Godot effects.','<h2>Explore the library</h2>'+cards(packs.filter(p=>['candy-kitchen','ironwood','stormwatch','paws-paths'].includes(p.slug))),cover(workshop[0]));
page('/games','Games','Explore Table Tanks VR, Putt Putt Party and Unreal prototypes by Wired Up Studios.',link('/mini-golf-assets','Explore Tiny Fairways'));
page('/mods','Minecraft mods','Explore NeoForge mods including Helpful Workers, Air Transport and Terraformer Tool.',link('/games','Browse games'));
page('/3d-models','3D model library','Explore individual 3D models from Wired Up Studios and browse related asset packs.', link('/asset-packs','Browse all asset packs'));
page('/asset-packs','3D game asset packs','Browse '+packs.length+' packs and '+total+' entries across realistic environments, low-poly models, vehicles and animation.',cards(packs),cover(packs[0]),false,{mainEntity:{'@type':'ItemList',itemListElement:packs.map((p,i)=>({'@type':'ListItem',position:i+1,url:base+route(p),name:p.title}))}});
for (const p of packs) {
  const list = rows[p.slug];
  const related = [...packs.filter(q=>q.category===p.category && q.slug!==p.slug),...packs.filter(q=>q.category!==p.category)].slice(0,3);
  const files = p.workshopModels && enabled ? link('/workshop/#pack/'+p.slug,'Inspect models and sounds')+' · '+link('/workshop/Downloads/'+p.slug+'.zip','Download ZIP') : 'Gallery preview';
  const contents = '<ul>'+list.map(([name,group])=>'<li>'+esc(name)+' · '+esc(group)+'</li>').join('')+'</ul>';
  page(route(p),p.title+' — '+(p.workshopModels?'Low-poly mini golf assets':p.category),p.description,
    '<p>'+files+'</p><img src="'+cover(p)+'" alt="'+esc(p.title+' — '+p.views[0])+'"><p>'+esc(p.stats.join(' · '))+'</p><p>'+esc(p.files||'')+'</p><h2 id="inventory">Asset inventory ('+list.length+')</h2>'+contents+'<h2>Related packs</h2>'+cards(related),cover(p),false,{creator:origin,genre:p.category});
}
const clips = json('src/fx-catalog.json');
const art = x => '/workshop/Effects/Packs/'+x.folder+'/Preview/'+x.id;
const watch = x => '<video controls playsinline preload="none" poster="'+art(x)+'.jpg" src="'+art(x)+'.mp4" aria-label="'+esc(x.title)+'"></video>';
const fx = [...new Set(clips.map(c=>c.pack))].map(pack=>{
  const list=clips.filter(c=>c.pack===pack), first=list[0];
  return '<section><h2>'+esc(pack)+'</h2>'+(enabled?link('/workshop/Effects/#'+first.id,'Preview and download '+pack):'')+'<div class="grid">'+list.map(c=>'<div><h3>'+esc(c.title)+'</h3>'+watch(c)+'<p>'+esc(c.summary)+' · '+c.cues.length+' audio cues</p></div>').join('')+'</div></section>';
}).join('');
page('/game-vfx','Godot visual effects with sound','Watch 24 effects from Spellbound, Weather Front and Motor Pool FX. Each clip pairs a Godot 4.8 effect with its own sound design. Some clips contain flashes.',fx,art(clips[0])+'.jpg',true);
page('/mini-golf-assets','Low-poly mini golf assets','Explore 74 Tiny Fairways courses and 1,332 models, including 155 animated props. Each kit includes 18 pieces to build a themed hole.',
  (enabled?link('/workshop/','Open Wired Workshop and download Tiny Fairways'):'')+ '<h2>Course kits</h2><div class="grid">'+workshop.map(p=>'<a class="kit" href="'+route(p)+'"><img loading="lazy" alt="'+esc(p.views[0])+'" src="'+cover(p)+'">'+esc(p.title)+' ↗</a>').join('')+'</div>' ,cover(workshop[0]),true);
const sounds=json("src/samples.json");
const player = '<label for="search">Find a sound or pack</label><input type="search" id="search" placeholder="Try rail bounce, cold start or Spellbound"><output id="count" aria-live="polite">'+sounds.length+' sounds</output>'+
  sounds.map(([group,name],i)=>'<div class="sound"><span>'+esc(group)+'</span> <strong>'+esc(name)+'</strong><audio controls preload="none" aria-label="'+esc(group+' '+name)+'" src="/workshop/Samples/'+String(i).padStart(3,"0")+'.mp3"></audio></div>').join("")+
  `<script>
  const rows = [...document.querySelectorAll(".sound")];
  document.querySelector("#search").oninput = e => {
    let shown = 0;
    for(const row of rows){
      row.hidden = !row.textContent.toLowerCase().includes(e.target.value.toLowerCase().trim());
      if(row.hidden) row.querySelector("audio").pause();
      else shown++;
    }
    document.querySelector("#count").textContent = shown + " of " + rows.length + " sounds";
  };
  document.addEventListener("play", e => {
    for(const audio of document.querySelectorAll("audio")) if(audio !== e.target && !audio.paused) audio.pause();
  }, true);
  </script>`;
page('/game-sound-effects','Game sound effects and ambience','Listen to 176 Workshop sounds and 112 FX Lab cues, from rail bounces and looping ambience to spell impacts and vehicle effects. These are compressed MP3 previews.',
  (enabled?'<p>'+link('/workshop/#sound','Workshop WAV downloads')+' · '+link('/workshop/Effects/','FX Lab WAV downloads')+'</p>':'')+player,art(clips[1])+'.jpg',true);
if(enabled){
  for(const [path,title,desc,img,links] of [
    ['/workshop/','Tiny Fairways | Wired Workshop','Download 74 mini golf kits, inspect 3D models, listen to Workshop audio and play the Godot 4.8 desktop project.',cover(workshop[0]),cards(workshop)],
    ['/workshop/Effects/','FX Lab | Godot effects and WAV downloads','Preview effects, listen to isolated cues and download Spellbound, Weather Front and Motor Pool FX.',art(clips[0])+'.jpg',link('/game-vfx','All 24 effects')]]){
    const file='dist'+path+'index.html';
    save(file,read(file).replace(/<title>.*?<\/title>/,()=>head(path,title,desc,img)).replace('<footer',()=>'<noscript>'+nav+links+'</noscript><footer'));
  }
}
save('dist/404.html','<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found | Wired Up Studios</title><meta name="robots" content="noindex">'+style+'<main class="catalog-html">'+nav+'<h1>Page not found</h1>'+link('/asset-packs','Browse the asset library')+'</main></html>');
save('dist/robots.txt','User-agent: *\nAllow: /\nSitemap: '+base+'/sitemap.xml\n');
save('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+[...routes].map(path=>'<url><loc>'+base+path+'</loc></url>').join('\n')+'\n</urlset>\n');
console.log('Prerendered',routes.size,'canonical URLs');

