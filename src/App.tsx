import { lazy, Suspense, useState } from "react";
import BootScreen from "./components/BootScreen";
import Channel from "./components/Channel";
import CircuitField from "./components/CircuitField";
import Connect from "./components/Connect";
import Footer from "./components/Footer";
import Games from "./components/Games";
import Hero from "./components/Hero";
import Lab from "./components/Lab";
import Models from "./components/Models";
import Mods from "./components/Mods";
import Nav from "./components/Nav";
import Ticker from "./components/Ticker";
import Ventures from "./components/Ventures";

const AssetPacks = lazy(() => import("./components/AssetPacks"));

export default function App() {
  const path = window.location.pathname.replace(/\/$/, "");
  const interiorPage = path !== "";
  const [booting, setBooting] = useState(() => {
    if (typeof window === "undefined") return true;
    const params = new URLSearchParams(window.location.search);
    return !interiorPage && params.get("boot") !== "0";
  });

  const modelsPage = path === "/3d-models";
  const packPage = path === "/asset-packs" || path.startsWith("/asset-packs/");
  return (
    <>
      {booting && <BootScreen onDone={() => setBooting(false)} />}
      <div
        className={`${interiorPage ? "site-interior" : "site-home"} relative min-h-dvh bg-void transition-opacity duration-700 ${
          booting ? "opacity-0" : "opacity-100"
        }`}
        aria-hidden={booting}
      >
        {!interiorPage && <>
        <CircuitField />
        <div className="noise" />
        <div className="pointer-events-none fixed inset-0 z-[1] bg-[radial-gradient(900px_500px_at_80%_-10%,rgba(210,255,31,0.08),transparent_55%),radial-gradient(700px_420px_at_0%_80%,rgba(155,224,0,0.05),transparent_50%)]" />
        </>}
        <Nav />
        <main>
          {packPage ? (
            <Suspense fallback={<p className="container-page pt-28" role="status">Loading asset packs…</p>}>
              <AssetPacks slug={path.slice("/asset-packs/".length)} />
            </Suspense>
          ) : modelsPage ? <Models /> : <>
          <Hero />
          <Ticker />
          <Ventures />
          <Channel />
          <Games />
          <Mods />
          <Lab />
          <Connect />
          </>}
        </main>
        <Footer />
      </div>
    </>
  );
}
