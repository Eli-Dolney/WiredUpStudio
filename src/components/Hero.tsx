const featured = [
  { title: "Table Tanks VR", href: "/games" },
  { title: "Atlas Dragon", href: "/3d-models#atlas-dragon" },
  { title: "Pirate Island", href: "/asset-packs/pirate" },
];

export default function Hero() {
  return (
    <>
      <section className="hero" aria-labelledby="title">
        <svg viewBox="0 0 360 320" className="circuit night" aria-hidden="true">
          <use href="#traces" />
        </svg>
        <svg
          viewBox="0 0 360 320"
          className="circuit night right"
          aria-hidden="true"
        >
          <use href="#traces" />
        </svg>
        <div className="wrap">
          <h1 id="title">
            Wired Up
            <span>
              Studios<i className="day">.</i>
            </span>
          </h1>
          <img
            src="/design/controller.png"
            className="pad day"
            alt=""
            width="1840"
            height="848"
          />
          <div className="description">
            <p className="intro">
              <span className="day">
                Independent games, mods and 3D assets.
              </span>
              <span className="night">
                Games, mods and 3D assets from our indie studio.
              </span>
            </p>
            <div className="actions">
              <a className="cta" href="/games">
                <span className="day">See our games</span>
                <span className="night">Explore games</span>
                <svg>
                  <use href="#forward" />
                </svg>
              </a>
              <a className="secondary night" href="/asset-packs">
                <svg>
                  <use href="#box" />
                </svg>
                <span>Browse 3D assets</span>
              </a>
            </div>
          </div>
        </div>
      </section>
      <div className="wrap">
        <nav className="shelf day" aria-label="Explore">
          <a href="/games">
            <svg>
              <use href="#pad" />
            </svg>
            <span>
              Games
              <svg className="arrow">
                <use href="#arrow" />
              </svg>
            </span>
          </a>
          <a href="/mods">
            <svg>
              <use href="#wrench" />
            </svg>
            <span>
              Mods
              <svg className="arrow">
                <use href="#arrow" />
              </svg>
            </span>
          </a>
          <a href="/asset-packs">
            <svg>
              <use href="#box" />
            </svg>
            <span>
              3D Assets
              <svg className="arrow">
                <use href="#arrow" />
              </svg>
            </span>
          </a>
        </nav>

        <section className="projects">
          <h2>Featured work</h2>
          <div className="tiles">
            {featured.map((item) => (
              <a key={item.href} href={item.href}>
                <figure>
                  <span className="art">
                    <img alt="" src="/design/featured.webp" />
                  </span>
                  <figcaption>
                    {item.title}
                    <svg className="arrow">
                      <use href="#arrow" />
                    </svg>
                  </figcaption>
                </figure>
              </a>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
