import { useEffect, useRef, useState } from "react";
import packs from "../asset-packs.json";
import "./AssetPacks.css";

type Pack = (typeof packs)[number];
const workshop = "Wired Workshop";
const latest = "New packs";
const categories = [latest, workshop, ...new Set(packs.map(pack => pack.category))];
const highlights = ["ltw-motion", "still-hours", "neo-san-francisco", "minneapolis", "greenfall", "embermoon", "science-museum", "pastel-cove", "copperleaf-mill", "pirate", "dragon-kingdom"];
const catalog = [
  ...highlights.map(slug => packs.find(pack => pack.slug === slug)!),
  ...packs.filter(pack => !highlights.includes(pack.slug)),
];
const isRealistic = (pack: Pack) => pack.category === "Realistic 1K and 4K";
const styleLabel = (pack: Pack) => pack.category === "Animation" ? "Godot 4.8" : isRealistic(pack) ? "" : "Low-poly";
const image = (pack: Pack, name: string | number) => `/pack-images/${pack.slug}/${name}.webp`;
const alt = (pack: Pack, index: number) => `${pack.title} — ${pack.views[index]}`;

function filters() {
  const params = new URLSearchParams(location.search);
  const category = params.get("category") ?? "";
  return { category: categories.includes(category) ? category : "", query: params.get("q") ?? "" };
}

function filterUrl(category: string, query: string) {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (query.trim()) params.set("q", query.trim());
  return params.size ? "?" + params.toString() : "";
}

function Catalog() {
  const [{ category, query }, setFilters] = useState(filters);
  const term = query.trim().toLowerCase();
  const visible = catalog.filter(pack =>
    (!category || pack.category === category || (category === latest && pack.latest) ||
      (category === workshop && pack.workshopModels)) &&
    [pack.title, pack.description, pack.summary, pack.category, ...pack.views, ...pack.stats,
      ...(pack.workshopModels ? [workshop, ...pack.workshopModels] : []),
      styleLabel(pack)].join(" ").toLowerCase().includes(term)
  );
  function change(next: string, search: string) {
    setFilters({ category: next, query: search });
    history.replaceState(null, "", "/asset-packs" + filterUrl(next, search));
  }
  const featured = packs.find(pack => pack.slug === "neo-san-francisco")!;
  return <>
    <section className="packs-intro">
      <img src={image(featured, 0)} alt={alt(featured, 0)} fetchPriority="high" />
      <div>
        <p className="kicker">3D Assets / Preview gallery</p>
        <h1 className="display">3D Asset <span>Packs</span></h1>
        <p>Explore {packs.length} packs of character animation, low-poly props and detailed city environments.</p>
      </div>
      <a href={`/asset-packs/${featured.slug}`}>{featured.title} ↗</a>
    </section>
    <section aria-label="Browse asset packs" id="browse">
      <div className="packs-tools">
        <h2 role="status">{visible.length} {visible.length === 1 ? "pack" : "packs"}</h2>
        <label>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>
          </svg>
          <input type="search" aria-label="Search packs" placeholder="Search packs, props, scenes…" value={query}
            onChange={e => change(category, e.target.value)} />
        </label>
      </div>
      <div className="packs-filters" role="group" aria-label="Pack collection or category">
        {["", ...categories].map(item =>
          <button key={item} aria-pressed={item === category} onClick={() => change(item, query)}>
            {item === latest ? "New & updated" : item || "All packs"}
          </button>
        )}
      </div>
      {visible.length === 0 && <div className="packs-empty">
        <p>No packs match these filters.</p>
        <button className="btn btn-volt" onClick={() => change("", "")}>Clear filters</button>
      </div>}
      <ul className="packs-grid">
        {visible.map((pack, index) =>
          <li key={pack.slug} id={pack.slug} className={pack.workshopModels ? "workshop-pack" : undefined}>
            <a className="pack-card" href={`/asset-packs/${pack.slug}${filterUrl(category, query)}`}>
              <img src={image(pack, "cover")} width="768" height={pack.workshopModels ? 480 : 432} alt={alt(pack, 0)}
                loading={index < 3 ? "eager" : "lazy"} decoding="async" />
              <div>
                <p className="pack-category">{pack.workshopModels ? "Workshop / " : ""}{pack.category}{pack.video && " / Video demo"}</p>
                <h3>{pack.title}<span aria-hidden="true">↗</span></h3>
                <p>{pack.summary}</p>
              </div>
              <ul>{pack.stats.slice(0, 3).map(stat => <li key={stat}>{stat}</li>)}</ul>
            </a>
          </li>
        )}
      </ul>
    </section>
  </>;
}

function Gallery({ pack }: { pack: Pack }) {
  const [selected, select] = useState(pack.video ? -1 : 0);
  const showVideo = selected === -1;
  const index = Math.max(0, selected);
  const dialog = useRef<HTMLDialogElement>(null);
  const count = pack.views.length;
  const step = (n: number) => select(i => i === -1 ? (n > 0 ? 0 : count - 1) : (i + n + count) % count);
  const caption = <span aria-live="polite">{index + 1} / {count}　{pack.views[index]}</span>;
  return <section className="pack-gallery" aria-label="Image gallery" onKeyDown={event => {
    if (event.target instanceof HTMLVideoElement) return;
    if (event.key === "ArrowLeft") step(-1);
    if (event.key === "ArrowRight") step(1);
  }}>
    {showVideo && pack.video ?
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
      {pack.views.map((view, i) =>
        <button key={view} aria-pressed={selected === i} onClick={() => select(i)}>
          <img src={image(pack, i ? i + "-thumb" : "cover")} alt={view} />
        </button>
      )}
    </div>
    <div className="pack-caption">{showVideo ? <span>Motion demo · 17 seconds · Silent</span> : caption}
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
  const { category, query } = filters();
  const realistic = isRealistic(pack);
  return <article className={pack.workshopModels ? "workshop-pack" : undefined}>
    <a className="pack-back" href={"/asset-packs" + filterUrl(category, query) + "#" + pack.slug}>
      ← {category || query ? "Back to results" : "All asset packs"}
    </a>
    <div className="pack-detail">
      <div className="pack-heading">
        <p className="pack-category">{pack.workshopModels && workshop + " / "}{pack.category}{styleLabel(pack) && " / " + styleLabel(pack)}</p>
        <h1>{pack.title}</h1>
        <p>{pack.description}</p>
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
    </section> : pack.workshopModels ? <section className="pack-contents workshop-contents">
      <h2>Inside the pack</h2>
      <ul>{pack.workshopModels.map(name => <li key={name}>{name}</li>)}</ul>
    </section> : <section className="pack-contents">
      <h2>Inside the pack</h2>
      <div>
        <h3>Models &amp; files</h3>
        <p>{pack.latest
          ? "The pack contains FBX models, 1K and 4K textures and a model inventory. This gallery offers image previews only."
          : "FBX models with levels of detail and collision shapes where needed, a Blender 4.4+ file, a demo scene, a CSV inventory and a Unity import script."}</p>
      </div>
      <div>
        <h3>{realistic ? "Materials & lighting" : "Mixing packs"}</h3>
        <p>{pack.materials ?? (realistic
          ? "Includes 1K and 4K PBR textures on a 4 m grid. Rain, haze and light glow appear only in the renders. No characters or animations are included."
          : "The low-poly packs use the same palette, meter scale and 4 m building grid." +
            (pack.slug === "nature" ? "" : " Their characters share a skeleton, with adult and child versions of the animations."))}</p>
      </div>
    </section>}
  </article>;
}

export default function AssetPacks({ slug }: { slug: string }) {
  const pack = packs.find(item => item.slug === slug);
  useEffect(() => {
    document.title = (pack?.title ?? (slug ? "Pack not found" : "3D Asset Packs")) + " · Wired Up Studios";
    if (!slug && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
  }, [pack, slug]);
  return <div className="container-page packs-page">
    {!slug ? <Catalog /> : pack ? <Detail pack={pack} /> :
      <><h1>Pack not found</h1><a className="pack-back" href="/asset-packs">← All asset packs</a></>}
  </div>;
}
