import { lazy, Suspense, useEffect } from "react";
import Footer from "./components/Footer";
import Hero from "./components/Hero";
import Nav from "./components/Nav";
import Symbols from "./components/Symbols";

const Games = lazy(() => import("./components/Games"));
const Mods = lazy(() => import("./components/Mods"));
const Models = lazy(() => import("./components/Models"));
const AssetPacks = lazy(() => import("./components/AssetPacks"));

// Preserve the original section links shared before Games and Mods had their own pages.
if (location.pathname === "/" && ["#games", "#mods"].includes(location.hash)) {
  history.replaceState(
    null,
    "",
    "/" + location.hash.slice(1) + location.search,
  );
}
const path = location.pathname.replace(/\/$/, "") || "/";
const catalog = path === "/asset-packs" || path.startsWith("/asset-packs/");
const titles: Record<string, string> = {
  "/games": "Games",
  "/mods": "Mods",
  "/3d-models": "Model library",
};
export default function App() {
  useEffect(() => {
    if (!document.querySelector("link[rel=canonical]") && titles[path]) document.title = titles[path] + " · Wired Up Studios";
    if (location.hash === "#connect")
      document.getElementById("contact")?.scrollIntoView();
  }, []);
  return (
    <>
      <Symbols />
      <Nav path={path} />
      <main className={path === "/" ? "site-home" : "site-interior"}>
        <Suspense
          fallback={
            <p className="container-page py-12" role="status">
              Loading…
            </p>
          }
        >
          {catalog ? (
            <AssetPacks slug={path.slice("/asset-packs/".length)} />
          ) : path === "/3d-models" ? (
            <Models />
          ) : path === "/games" ? (
            <Games />
          ) : path === "/mods" ? (
            <Mods />
          ) : path === "/" ? (
            <Hero />
          ) : (
            <div className="container-page section">
              <h1 className="page-title">Page not found</h1>
              <a className="pack-back" href="/">
                ← Home
              </a>
            </div>
          )}
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
