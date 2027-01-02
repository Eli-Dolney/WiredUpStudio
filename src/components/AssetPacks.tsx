import { useEffect, useMemo, useRef, useState } from "react";
import packs from "../asset-packs.json";
import summary from "../asset-summary.json";
import inventoryUrl from "../asset-inventory.json?url";
import "./AssetPacks.css";

type Pack = (typeof packs)[number];
type Row = [name: string, group: string, kind: string, description?: string];
type Item = { pack: Pack; row: Row; text: string; scene?: number };
type Index = Record<string, Item[]>;
const counts: Record<string, { count: number; types: string[] }> = summary;
const workshop = "Wired Workshop";
const categories = [workshop, ...new Set(packs.map(pack => pack.category))];
const kinds = [...new Set(Object.values(counts).flatMap(entry => entry.types))].sort();
const styles = ["Realistic", "Low-poly", "Animation"];
const style = (p: Pack) => p.video ? "Animation" : ["Realistic 1K and 4K", "Astra vehicles"].includes(p.category) ? "Realistic" : "Low-poly";
const styleLabel = (p: Pack) => p.video ? "Godot 4.8" : style(p) === "Low-poly" ? "Low-poly" : "";
const featuredOrder = [
  "retro-future-paris", "high-orbit", "wildroot", "eastwind",
  "four-walls", "pawprint", "coldwatch", "redreach",
  "lutetia", "retro-future-atomic", "far-reach", "roofline",
  "ironwood", "stormwatch", "take-two", "big-air", "paws-paths", "stillwater", "still-hours", "crosstown", "lived-in", "signpost", "curbside", "astra-air-ii", "astra-city", "astra-air", "rampart", "astra-armor", "ltw-motion", "neo-san-francisco", "minneapolis", "greenfall", "embermoon"];
function priority(pack: Pack) {
  const i = featuredOrder.indexOf(pack.slug);
  return (pack.latest ? 0 : featuredOrder.length + 1) + (i < 0 ? featuredOrder.length : i);
}
const catalog = [...packs].sort((a, b) => priority(a) - priority(b));
const total = Object.values(counts).reduce((n, s) => n + s.count, 0);
const number = (n: number) => n.toLocaleString("en-US");
const image = (pack: Pack, name: string | number) => pack.workshopModels
  ? `/workshop/Art/${pack.slug}/${String(name).startsWith("1") ? "Lineup" : "Course"}.jpg`
  : `/pack-images/${pack.slug}/${name}.webp`;
const alt = (pack: Pack, index: number) => `${pack.title} — ${pack.views[index]}`;
const words = (s: string) => s.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ");
const normalize = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const tokens = (s: string) => normalize(s).split(" ").filter(Boolean);
const matches = (text: string, terms: string[]) => terms.every(word => text.includes(word));
const title = (r: Row) => words(r[0].replace(/^(SM|SK|BLD|VEH)_/, "").replace(/^(CB|LI|Chr|Ani|Veh|Bld|Env|Prop|Still|NShore|PCove|EM|GF|TF|SF|CW|FR|FW|HO|LU|RR|RA|RP|RL|WR)_/, ""));
const rooms = new Map(packs.find(p => p.slug === "still-hours")!.views.map((caption, i) =>
  [caption.split(" · ")[0].replace(/^The /, "").replaceAll(" ", ""), i]));
const itemId = (item: Item) => "entry-" + item.pack.slug + "-" + encodeURIComponent(item.row[0]);
const packText = new Map(packs.map(p => [p, normalize([p.title, p.summary, p.description, p.category,
  style(p), ...p.views, ...p.stats, p.workshopModels ? workshop : ""].join(" "))]));

let pending: Promise<Index> | undefined;
function loadIndex() {
  return pending ??= fetch(inventoryUrl).then(async response => {
    if (!response.ok) throw Error();
    const data: Record<string, Row[]> = await response.json();
    const index: Index = {};
    for (const pack of packs) {
      const rows = data[pack.slug];
      if (rows.length !== counts[pack.slug].count) throw Error();
      index[pack.slug] = rows.map(row => {
        const scene = pack.slug === "still-hours" ? rooms.get(row[1]) : undefined;
        const caption = scene === undefined ? "" : pack.views[scene];
        return { pack, row, scene, text: normalize([row.join(" "), words(row[0]), words(row[1]), caption].join(" ")) };
      });
    }
    return index;
  }).catch(error => { pending = undefined; throw error; });
}

function useIndex(needed: boolean) {
  const [index, setIndex] = useState<Index>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!needed || index || failed) return;
    let active = true;
    loadIndex().then(data => { if (active) setIndex(data); }, () => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [needed, failed, index]);
  const status = needed && !index && <div className="packs-empty" role="status">
    {failed ? <><p>Couldn’t load the inventory.</p><button className="btn btn-volt" onClick={() => setFailed(false)}>Retry</button></>
      : "Loading inventory…"}
  </div>;
  return { index, status };
}

const modes = { packs: "Packs", assets: "Assets", new: "What’s new" };
type Filters = { view: string; q: string; category: string; type: string; style: string; page: number };
function filters(): Filters {
  const params = new URLSearchParams(location.search);
  const read = (key: string, options: string[]) => {
    const value = params.get(key) ?? "";
    return options.includes(value) ? value : "";
  };
  const linked = catalog.findIndex(pack => pack.slug === location.hash.slice(1));
  const defaultPage = linked < 0 || params.size ? 1 : Math.floor(linked / 24) + 1;
  return {
    view: params.get("category") === "New packs" ? "new" : read("view", Object.keys(modes)) || "packs",
    q: params.get("q") ?? "", category: read("category", categories), type: read("type", kinds),
    style: read("style", styles), page: Math.max(1, Math.floor(Number(params.get("page") ?? defaultPage)) || 1)
  };
}
function filterUrl(f: Filters, item?: Item) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(f)) {
    if (value && !(key === "view" && value === "packs") && !(key === "page" && value === 1))
      params.set(key, String(value));
  }
  if (item) {
    params.set("item", item.row[0]);
    if (item.scene !== undefined) params.set("scene", String(item.scene));
  }
  return params.size ? "?" + params.toString() : "";
}

function Pager({ page, pages, go }: { page: number; pages: number; go: (n: number) => void }) {
  if (pages < 2) return null;
  return <nav className="asset-pages" aria-label="Result pages">
    <button disabled={page <= 1} onClick={() => go(page - 1)}>← Prev</button>
    <label>Page <input type="number" min="1" max={pages} key={page} defaultValue={page} aria-label="Go to page"
      onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }}
      onBlur={e => {
        const n = e.currentTarget.valueAsNumber;
        if (Number.isInteger(n) && n > 0 && n <= pages && n !== page) go(n);
        else e.currentTarget.value = String(page);
      }} /> of {number(pages)}</label>
    <button disabled={page >= pages} onClick={() => go(page + 1)}>Next →</button>
  </nav>;
}

function ItemRows({ items, state }: { items: Item[]; state?: Filters }) {
  return <ul className="asset-list">{items.map(item => {
    const { pack, row } = item;
    const label = title(row);
    const content = <>
      <span className="asset-name"><strong>{label}</strong>
        {row[3] && <span>{row[3]}</span>}
        {label !== row[0] && <code>{row[0]}</code>}
      </span>
      <span className="asset-type">{row[2]}{row[1] !== row[2] && <small>{words(row[1])}</small>}</span>
    </>;
    return <li key={itemId(item)} id={itemId(item)} className={location.hash === "#" + itemId(item) ? "returned-entry" : undefined}>
      {state ? <a href={`/asset-packs/${pack.slug}${filterUrl(state, item)}#inventory`}>
        {content}
        <span className="asset-source"><img loading="lazy" width="64" height="40" src={image(pack, "cover")} alt="" />
          {pack.title} <span aria-hidden="true">↗</span></span>
      </a> : <div>{content}</div>}
    </li>;
  })}</ul>;
}

function Inventory({ pack }: { pack: Pack }) {
  const selected = new URLSearchParams(location.search).get("item");
  const [q, search] = useState(selected || "");
  const [page, setPage] = useState(1);
  const { index, status } = useIndex(true);
  const terms = tokens(q);
  const rows = (index?.[pack.slug] ?? []).filter(item =>
    q === selected ? item.row[0] === selected : matches(item.text, terms));
  const size = pack.workshopModels ? 18 : 16;
  useEffect(() => {
    if (index && location.hash === "#inventory") document.getElementById("inventory")?.scrollIntoView({ behavior: "instant" });
  }, [index]);
  return <section className="pack-inventory" id="inventory">
    <div className="packs-tools">
      <h2>Asset inventory</h2>
      <label><input type="search" aria-label="Search this pack" placeholder="Search this pack…" value={q}
        onChange={e => { search(e.target.value); setPage(1); }} /></label>
    </div>
    {status || <>
      {q === selected && rows[0]?.scene !== undefined && <a href="#gallery" className="inventory-link">
        View {pack.views[rows[0].scene]} ↑
      </a>}
      <div className="asset-status"><span role="status">{number(rows.length)} of {number(counts[pack.slug].count)} entries</span>
        {q && <button onClick={() => { search(""); setPage(1); }}>Show all</button>}
      </div>
      <ItemRows items={rows.slice((page-1)*size, page*size)} />
      <Pager page={page} pages={Math.ceil(rows.length/size)} go={n => {
        setPage(n); document.getElementById("inventory")?.scrollIntoView();
      }}/>
    </>}
  </section>;
}

function Catalog() {
  const [f, setFilters] = useState(filters);
  const { view, category, q, type, style: look } = f;
  const assets = view === "assets";
  const { index, status } = useIndex(assets || !!q.trim());
  const { visible, entries } = useMemo(() => {
    const terms = tokens(q);
    const entries: Item[] = [];
    const visible = catalog.filter(p => {
      if ((view === "new" && !p.latest) || (look && style(p) !== look) ||
        (category && p.category !== category && !(category === workshop && p.workshopModels)) ||
        (type && !counts[p.slug].types.includes(type))) return false;
      if (!assets && matches(packText.get(p)!, terms)) return true;
      const packName = normalize(p.title + " " + style(p));
      const rest = terms.filter(term => !packName.includes(term));
      const before = entries.length;
      for (const item of index?.[p.slug] ?? []) {
        if ((!type || item.row[2] === type) && matches(item.text, rest)) {
          if (!assets) return true;
          entries.push(item);
        }
      }
      return entries.length > before;
    });
    return { visible, entries };
  }, [view, category, q, type, look, assets, index]);
  const count = assets ? entries.length : visible.length;
  const size = assets ? 40 : 24;
  const pages = Math.ceil(count/size);
  const page = Math.min(f.page, pages || 1);
  const start = (page - 1)*size;
  function change(values: Partial<Filters>) {
    const next = { ...f, page: 1, ...values };
    setFilters(next);
    history.replaceState(null, "", "/asset-packs" + filterUrl(next));
  }
  const ready = !status;
  useEffect(() => {
    if (ready && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
  }, [ready]);
  const featured = catalog[0];
  const select = (key: "type" | "style" | "category", options: string[], label: string) =>
    <select aria-label={label} value={f[key]} onChange={e => change({ [key]: e.target.value })}>
      <option value="">All {label}</option>{options.map(value => <option key={value}>{value}</option>)}
    </select>;
  return <>
    <section className="packs-intro">
      <img src={image(featured, 0)} alt={alt(featured, 0)} fetchPriority="high" />
      <div>
        <p className="kicker">Wired Up Studios / 3D</p>
        <h1 className="display">Asset <span>Library</span></h1>
        <p><b>{number(packs.length)}</b> packs　·　<b>{number(total)}</b> asset entries</p>
      </div>
      <a href={`/asset-packs/${featured.slug}`}>{featured.title} ↗</a>
    </section>
    <nav className="workshop-nav" aria-label="Workshop collections">
      <a href="/mini-golf-assets">74 mini golf kits ↗</a>
      <a href="/game-sound-effects">Sound effects ↗</a>
      <a href="/game-vfx">FX Lab ↗</a>
    </nav>
    <section aria-label="Browse asset packs" id="browse">
      <div className="asset-tabs" role="group" aria-label="Browse by">
        {Object.entries(modes).map(([key,label]) =>
          <button key={key} aria-pressed={view === key} onClick={() => change({view:key})}>{label}
            {key === "new" && <small>{packs.filter(p => p.latest).length}</small>}</button>)}
      </div>
      <div className="packs-tools asset-search">
        <label>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>
          </svg>
          <input type="search" aria-label="Search packs and assets" placeholder="Search packs, models, props…" value={q}
            onChange={e => change({q:e.target.value})} />
        </label>
        {select("type", kinds, "types")}{select("style", styles, "styles")}{select("category", categories, "collections")}
      </div>
      {status || <>
        <div className="asset-status">
          <span role="status">{count ? number(start+1) + "–" + number(Math.min(start+size,count)) + " of " : ""}
            {number(count)} {assets && (count === 1 ? "asset entry in " : "asset entries in ") + number(visible.length)} {visible.length === 1 ? "pack" : "packs"}</span>
          {(q || category || type || look) && <button onClick={() => change({q:"",type:"",category:"",style:""})}>Clear filters ×</button>}
        </div>
        {assets && <p className="asset-guide">Shared models appear once per pack. Select an entry to see it in its pack.</p>}
        {!count && <div className="packs-empty"><p>No results. Try a different search or clear the filters.</p></div>}
        {assets ? <ItemRows items={entries.slice(start,start+size)} state={f} /> :
          <ul className="packs-grid">
            {visible.slice(start,start+size).map((pack, i) =>
              <li key={pack.slug} id={pack.slug} className={pack.workshopModels ? "workshop-pack" : undefined}>
                <a className="pack-card" href={`/asset-packs/${pack.slug}${filterUrl(f)}`}>
                  {!pack.workshopModels && pack.release && <span className="asset-badge">{pack.release}</span>}
                  <img src={image(pack, "cover")} width="768" height={pack.workshopModels ? 480 : 432} alt={alt(pack, 0)}
                    loading={i < 3 ? "eager" : "lazy"} decoding="async" />
                  <div>
                    <p className="pack-category">{pack.workshopModels ? "Workshop / " : ""}{pack.category}{pack.video && " / Video demo"}</p>
                    <h3>{pack.title}<span aria-hidden="true">↗</span></h3>
                    <p>{pack.summary}</p>
                  </div>
                  <ul>{pack.stats.slice(0, 3).map(stat => <li key={stat}>{stat}</li>)}</ul>
                </a>
              </li>
            )}
          </ul>}
        <Pager page={page} pages={pages} go={n => {
          change({page:n}); document.getElementById("browse")?.scrollIntoView();
        }} />
      </>}
    </section>
  </>;
}

function Gallery({ pack }: { pack: Pack }) {
  const scene = Number(new URLSearchParams(location.search).get("scene"));
  const [selected, select] = useState(pack.video ? -1 : pack.views[scene] ? scene : 0);
  const showVideo = selected === -1;
  const index = Math.max(0, selected);
  const dialog = useRef<HTMLDialogElement>(null);
  const count = pack.views.length;
  const step = (n: number) => select(i => i === -1 ? (n > 0 ? 0 : count - 1) : (i + n + count) % count);
  const caption = <span aria-live="polite">{index + 1} / {count}　{pack.views[index]}</span>;
  return <section id="gallery" className="pack-gallery" aria-label="Image gallery" onKeyDown={event => {
    if (event.target instanceof HTMLVideoElement) return;
    if (event.key === "ArrowLeft") step(-1);
    if (event.key === "ArrowRight") step(1);
  }}>
    {showVideo && pack.workshopModels ?
      <video className="pack-main" autoPlay controls playsInline loop poster={`/workshop/Art/${pack.slug}/Motion.jpg`}
        src={`/workshop/Art/${pack.slug}/Motion.mp4`} aria-label={pack.title+" motion and sound"} />
    : showVideo && pack.video ?
      <video className="pack-main" preload="none" controls playsInline poster={image(pack, 0)}
        src={`/pack-images/${pack.slug}/${pack.video}`} aria-label={pack.title + " movement demo"} />
    : <button className="pack-main" aria-label={`Enlarge ${pack.views[index]}`} onClick={() => dialog.current?.showModal()}>
      <img src={image(pack, index)} alt={alt(pack, index)} fetchPriority="high" />
      <svg width="38" height="38" viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M10 16v-6h6m4 0h6v6m0 4v6h-6m-4 0h-6v-6" />
      </svg>
    </button>}
    <div className={count > 6 ? "pack-thumbs pack-thumbs-grid" : "pack-thumbs"}>
      {pack.video && <button className="pack-demo" aria-pressed={showVideo} aria-label="Video demo" onClick={() => select(-1)}>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M6 3v18l15-9z" /></svg>
        Demo
      </button>}
      {pack.workshopModels && <button className="pack-demo" aria-pressed={showVideo} onClick={() => select(-1)}>
        <span aria-hidden="true">▶</span>Motion &amp; sound</button>}
      {pack.views.map((view, i) =>
        <button key={view} aria-pressed={selected === i} onClick={() => select(i)}>
          <img src={image(pack, i ? i + "-thumb" : "cover")} alt={view} />
        </button>
      )}
    </div>
    <div className="pack-caption">{showVideo ? <span>{pack.workshopModels ? "In Godot · Animation with sound" : "Motion demo · 17 seconds · Silent"}</span> : caption}
      {pack.inventory && <a href={image(pack, "inventory")} target="_blank" rel="noreferrer">View all pieces ↗</a>}
    </div>
    <dialog ref={dialog} aria-label={pack.title + " gallery"} onClick={event => {
      if (event.target === dialog.current) dialog.current?.close();
    }}>
      <div className="pack-caption">
        {caption}
        <button aria-label="Previous image" onClick={() => step(-1)}>←</button>
        <button aria-label="Next image" onClick={() => step(1)}>→</button>
        <button aria-label="Close gallery" onClick={() => dialog.current?.close()}>×</button>
      </div>
      <img src={image(pack, index)} alt={alt(pack, index)} />
    </dialog>
  </section>;
}

function Detail({ pack }: { pack: Pack }) {
  const f = filters();
  const item = new URLSearchParams(location.search).get("item");
  const anchor = item ? "entry-" + pack.slug + "-" + encodeURIComponent(item) : pack.slug;
  const realistic = style(pack) === "Realistic";
  return <article className={pack.workshopModels ? "workshop-pack" : undefined}>
    <a className="pack-back" href={"/asset-packs" + filterUrl(f) + "#" + anchor}>
      ← {filterUrl(f) ? "Back to results" : "All asset packs"}
    </a>
    <div className="pack-detail">
      <div className="pack-heading">
        <p className="pack-category">{pack.workshopModels && workshop + " / "}{pack.category}{styleLabel(pack) && " / " + styleLabel(pack)}</p>
        <h1>{pack.title}</h1>
        <p>{pack.description}</p>
        {!pack.workshopModels && <p>Gallery preview</p>}
        {pack.workshopModels && <p>Gallery preview · <a href="/mini-golf-assets">All 74 course kits ↗</a></p>}
        <a className="inventory-link" href="#inventory">Browse {counts[pack.slug].count} entries ↓</a>
      </div>
      <Gallery pack={pack} />
      <div className="pack-info">
        <ul>{pack.stats.map(stat => {
          const [number, ...label] = stat.split(" ");
          return <li key={stat}><b>{number}</b> {label.join(" ")}</li>;
        })}</ul>
        {pack.note && <p>{pack.note}</p>}
      </div>
    </div>
    {pack.category === "Animation" ? <section className="pack-contents">
      <h2>Inside the pack</h2>
      <div>
        <h3>Characters &amp; actions</h3>
        <p>Switch between Alex, Maya and a mannequin. Run, vault and climb, or use doors, levers and ladders. Version 2.1 updates joint movement and the ground slide.</p>
      </div>
      <div>
        <h3>Motion matching</h3>
        <p>The controller searches captured movements ten times a second. Hand-posed actions include slides and climbs. Motion data comes from the CMU Graphics Lab Motion Capture Database, with BVH conversion by Bruce Hahne. Character assets come from MakeHuman.</p>
      </div>
    </section> : !pack.workshopModels && <section className="pack-contents">
      <h2>Inside the pack</h2>
      <div>
        <h3>Models &amp; files</h3>
        <p>{pack.files ?? (pack.materials
          ? "The pack includes FBX models, textures and a model inventory. This gallery offers image previews only."
          : "FBX models with levels of detail and collision shapes where needed, a Blender 4.4+ file, a demo scene, a CSV inventory and a Unity import script.")}</p>
      </div>
      <div>
        <h3>{realistic ? "Materials & lighting" : "Mixing packs"}</h3>
        <p>{pack.materials ?? (realistic
          ? "Includes 1K and 4K PBR textures on a 4 m grid. Rain, haze and light glow appear only in the renders. No characters or animations are included."
          : "The low-poly packs use the same palette, meter scale and 4 m building grid." +
            (pack.slug === "nature" ? "" : " Their characters share a skeleton, with adult and child versions of the animations."))}</p>
      </div>
    </section>}
    <Inventory pack={pack} />
    <nav className="workshop-nav" aria-label="Related packs">
      <strong>Related packs</strong>
      {packs.filter(other => other.category === pack.category && other.slug !== pack.slug).slice(0, 3).map(other =>
        <a key={other.slug} href={"/asset-packs/" + other.slug}>{other.title} ↗</a>)}
      <a href="/asset-packs">All packs ↗</a>
    </nav>
  </article>;
}

export default function AssetPacks({ slug }: { slug: string }) {
  const pack = packs.find(item => item.slug === slug);
  useEffect(() => {
    if (!document.querySelector("link[rel=canonical]")) document.title = (pack?.title ?? (slug ? "Pack not found" : "3D Asset Library")) + " · Wired Up Studios";
  }, [pack, slug]);
  return <div className="container-page packs-page">
    {!slug ? <Catalog /> : pack ? <Detail pack={pack} /> :
      <><h1>Pack not found</h1><a className="pack-back" href="/asset-packs">← All asset packs</a></>}
  </div>;
}
