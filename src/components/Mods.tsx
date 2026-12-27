import { PageTitle } from "./Symbols";
import { minecraftMods, bo3Mods } from "../data";

type Mod = { title: string; tag: string; note: string; href?: string };
function ModList({ title, mods }: { title: string; mods: Mod[] }) {
  return (
    <section className="mod-group">
      <h2>{title}</h2>
      <div className="mod-grid">
        {mods.map((mod) => {
          const content = (
            <>
              <p className="kicker">{mod.tag}</p>
              <h3>{mod.title}</h3>
              <p>{mod.note}</p>
              {mod.href && (
                <span>
                  View on GitHub{" "}
                  <svg
                    className="arrow"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                  >
                    <use href="#arrow" />
                  </svg>
                </span>
              )}
            </>
          );
          return mod.href ? (
            <a key={mod.title} href={mod.href} target="_blank" rel="noreferrer">
              {content}
            </a>
          ) : (
            <article key={mod.title}>{content}</article>
          );
        })}
      </div>
    </section>
  );
}
export default function Mods() {
  return (
    <div id="mods" className="container-page section">
      <PageTitle>Mods</PageTitle>
      <p className="lede">
        Open-source Minecraft projects and custom Black Ops III Zombies maps in
        development.
      </p>
      <ModList title="Minecraft" mods={minecraftMods} />
      <ModList title="Black Ops III" mods={bo3Mods} />
    </div>
  );
}
