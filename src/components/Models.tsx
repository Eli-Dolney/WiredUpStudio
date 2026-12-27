import { PageTitle } from "./Symbols";
import { useEffect, useState } from "react";
import "./Models.css";
import StandaloneDownloads from "./StandaloneDownloads";
import AtlasDragon from "./atlas/AtlasDragon";
import EnvironmentPacks from "./EnvironmentPacks";
import GameAssetLibrary from "./GameAssetLibrary";
type Animal = {
  id: string;
  name: string;
  triangles: number;
  bones: number;
  clips: string[];
};
type Pack = { id: string; title: string; animals: Animal[]; bytes: number };
const descriptions: Record<string, string> = {
  safari: "Big personalities. Wild beginnings.",
  ocean: "A whole world beneath the surface.",
  arctic: "Built for the quieter, colder corners.",
  ember: "A little heat for your next world.",
  crystal: "Glowing gems and creatures from deep underground.",
  sky: "Winged wonders and creatures of the storm.",
  outback: "Koalas, emus, and the Opal Kangaroo.",
  fossil: "Dinosaurs from Compy to Amberheart Rex.",
  dunes: "Desert wildlife and the Mirage Sphinx.",
  abyss: "Deep-sea creatures and the Voidmaw Kraken.",
  jungle: "Rainforest color. Canopy-sized personalities.",
};
const sections = [
  ["game-assets", "Game assets"],
  ["environments", "Worlds & mini golf"],
  ["atlas-dragon", "Atlas Dragon"],
  ["standalone", "Props"],
  ["packs", "Animals"],
];
function currentSection() {
  const key = location.hash.slice(1);
  if (key.startsWith("environment-")) return "environments";
  if (key === "model-preview" || key.startsWith("pack-")) return "packs";
  return sections.some(([id]) => key === id) ? key : "game-assets";
}
export default function Models() {
  const [section, select] = useState(currentSection);
  useEffect(() => {
    function onHash() {
      if (!["#top", "#contact"].includes(location.hash))
        select(currentSection());
    }
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  return (
    <div className="models-page container-page section">
      <PageTitle>Model library</PageTitle>
      <p className="lede">
        Explore downloadable models and scenes, or{" "}
        <a href="/asset-packs">preview the 43 asset packs ↗</a>
      </p>
      <nav className="library-nav" aria-label="Model collections">
        {sections.map(([id, label]) => (
          <a
            key={id}
            href={"#" + id}
            aria-current={section === id ? "location" : undefined}
          >
            {label}
          </a>
        ))}
      </nav>
      {section === "game-assets" && <GameAssetLibrary />}
      {section === "environments" && <EnvironmentPacks />}
      {section === "atlas-dragon" && <AtlasDragon />}
      {section === "standalone" && <StandaloneDownloads />}
      {section === "packs" && <AnimalPacks />}
    </div>
  );
}

function AnimalPacks() {
  const [packs, setPacks] = useState<Pack[]>([]),
    [error, setError] = useState(false),
    [filter, setFilter] = useState("all"),
    [selected, setSelected] = useState<{ pack: Pack; animal: Animal } | null>(
      null,
    );
  useEffect(() => {
    const abort = new AbortController();
    fetch("/models/catalog.json", { signal: abort.signal })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then(setPacks)
      .catch((e) => {
        if (e.name !== "AbortError") setError(true);
      });
    return () => abort.abort();
  }, []);
  function preview(pack: Pack, animal: Animal) {
    setSelected({ pack, animal });
    requestAnimationFrame(() =>
      document.getElementById("model-preview")?.scrollIntoView({
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
        block: "start",
      }),
    );
  }
  return (
    <>
      <aside className="models-license">
        <span className="kicker">A note on use</span>
        <p>
          The 56 animals in the Safari, Ocean, Arctic, Ember, Crystal, Sky, and
          Jungle packs are available under CC0 1.0 Universal for personal and
          commercial use, modification, and redistribution. Credit appreciated,
          never required.{" "}
          <a href="/models/LICENSE.txt" target="_blank" rel="noreferrer">
            Read the asset license and scope ↗
          </a>
        </p>
      </aside>
      <section id="packs" className="models-collection">
        <div className="models-section-title">
          <div>
            <p className="kicker">Choose your habitat</p>
            <h2>Biome packs</h2>
          </div>
          <div className="models-filters" aria-label="Filter biome packs">
            {["all", ...packs.map((pack) => pack.id)].map((id) => (
              <button
                key={id}
                aria-pressed={filter === id}
                onClick={() => setFilter(id)}
              >
                {id === "all"
                  ? "All packs"
                  : packs.find((pack) => pack.id === id)?.title || id}
              </button>
            ))}
          </div>
        </div>
        {error ? (
          <p role="alert">
            The asset catalog could not load. Please refresh to try again.
          </p>
        ) : packs.length === 0 ? (
          <p role="status">Loading the collection…</p>
        ) : (
          <div className="models-grid">
            {packs
              .filter((p) => filter === "all" || p.id === filter)
              .map((pack, index) => (
                <article className={`model-pack pack-${pack.id}`} key={pack.id}>
                  <div className="model-pack-top">
                    <span>BIOME / {pack.id.toUpperCase()}</span>
                    <span>{pack.animals.length} ANIMALS</span>
                  </div>
                  <button
                    className="model-art"
                    onClick={() => preview(pack, pack.animals[0])}
                    aria-label={`Preview ${pack.title} animals in 3D`}
                  >
                    <img
                      src={`/models/${pack.id}.png`}
                      alt={`Original ${pack.title} models: ${pack.animals.map((a) => a.name).join(", ")}`}
                      loading={index > 1 ? "lazy" : "eager"}
                    />
                    <span>Explore in 3D ↗</span>
                  </button>
                  <div className="model-pack-body">
                    <h3>{pack.title} pack</h3>
                    <p>{descriptions[pack.id]}</p>
                    <div
                      className="model-animal-list"
                      aria-label={`${pack.title} animal previews`}
                    >
                      {pack.animals.map((a) => (
                        <button
                          key={a.id}
                          onClick={() => preview(pack, a)}
                          title={`View ${a.name} in 3D`}
                        >
                          {a.name}
                          <span>↗</span>
                        </button>
                      ))}
                    </div>
                    <div className="model-formats">
                      glTF + animations · OBJ / MTL · Blockbench
                    </div>
                    <a
                      className="btn btn-volt model-download"
                      href={`/models/${pack.id}-animal-pack.zip`}
                      download
                    >
                      Download pack{" "}
                      <span>
                        ZIP · {(pack.bytes / 1048576).toFixed(1)} MB ↓
                      </span>
                    </a>
                  </div>
                </article>
              ))}
          </div>
        )}
      </section>
      <section
        id="model-preview"
        className="model-inspector"
        aria-label="Interactive model inspector"
      >
        <div className="models-section-title">
          <div>
            <p className="kicker">Up close / Actual exported geometry</p>
            <h2>{selected ? selected.animal.name : "Take one for a spin."}</h2>
          </div>
          {selected && (
            <button className="model-close" onClick={() => setSelected(null)}>
              Close preview ×
            </button>
          )}
        </div>
        {selected ? (
          <>
            <iframe
              key={`${selected.pack.id}-${selected.animal.id}`}
              src={`/models/viewer.html?pack=${selected.pack.id}&animal=${selected.animal.id}`}
              title={`${selected.animal.name} interactive animated 3D preview`}
            />
            <div className="model-inspector-note">
              <span>
                {selected.pack.title} ·{" "}
                {selected.animal.triangles.toLocaleString()} triangles ·{" "}
                {selected.animal.bones} bones
              </span>
              <a
                href={`/models/${selected.pack.id}/${selected.animal.id}.gltf`}
                download
              >
                Download this glTF ↓
              </a>
            </div>
          </>
        ) : (
          <p>
            Select an animal above to rotate its model, play all seven exported
            clips, and inspect the rig. Only the selected model loads.
          </p>
        )}
      </section>
      <section className="models-details">
        <div>
          <p className="kicker">Inside every animal pack</p>
          <h2>Open it. Make it yours.</h2>
          <p>
            Editable Blockbench meshes, static OBJ/MTL exports, palette files,
            weighted glTF rigs, pose metadata, and the original art notes. No
            account. No checkout.
          </p>
        </div>
        <div>
          <h3>Know your files</h3>
          <p>
            <strong>glTF</strong> includes Idle, Walk, Flee, Rest, Eat, Drink,
            and Alert. Aquatic Walk clips use swimming motion; the phoenix uses
            grounded movement. Stormreach rigs include wing and hover motion.
          </p>
          <p>
            <strong>OBJ and Blockbench</strong> are static sources. Scale varies
            between Safari source meshes and rigged exports. Read the included
            import notes; Roblox import and gameplay compatibility still need
            testing.
          </p>
          <a
            className="model-notes-link"
            href="/models/ART-NOTES.txt"
            target="_blank"
            rel="noreferrer"
          >
            Read source and import notes ↗
          </a>
        </div>
      </section>
    </>
  );
}
