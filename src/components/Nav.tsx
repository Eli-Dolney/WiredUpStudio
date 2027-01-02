import { useEffect, useRef, useState } from "react";
import { links } from "../data";

const device = matchMedia("(prefers-color-scheme: dark)");
function savedMode() {
  try {
    const choice = localStorage.getItem("wired-theme");
    if (choice === "light" || choice === "dark") return choice;
  } catch {
    /* Storage may be disabled. */
  }
  return "auto";
}

function Appearance() {
  const [mode, setMode] = useState<string>(savedMode);
  useEffect(() => {
    function apply() {
      const dark = mode === "auto" ? device.matches : mode === "dark";
      const theme = dark ? "dark" : "light";
      const change = () => {
        document.documentElement.dataset.theme = theme;
        document
          .querySelector('meta[name="theme-color"]')
          ?.setAttribute("content", dark ? "#070809" : "#fff8ee");
      };
      if (
        document.documentElement.dataset.theme !== theme &&
        document.startViewTransition &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        document.startViewTransition(change);
      else change();
    }
    function sync(e: StorageEvent) {
      if (e.key === "wired-theme" || e.key === null) setMode(savedMode());
    }
    function restore() {
      setMode(savedMode());
    }
    apply();
    window.addEventListener("pageshow", restore);
    device.addEventListener("change", apply);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("pageshow", restore);
      device.removeEventListener("change", apply);
      window.removeEventListener("storage", sync);
    };
  }, [mode]);
  const icons = [
    [
      "light",
      "Light",
      <>
        <circle cx="12" cy="12" r="4.5" />
        <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
      </>,
    ],
    [
      "auto",
      "Use device theme",
      <>
        <rect x="2" y="4" width="20" height="14" rx="2" />
        <path d="M12 18v3m-4 0h8" />
      </>,
    ],
    [
      "dark",
      "Dark",
      <path d="M20.9 14.3A9.3 9.3 0 0 1 9.7 3.1a9.2 9.2 0 1 0 11.2 11.2Z" />,
    ],
  ] as const;
  return (
    <div className="tools" role="group" aria-label="Appearance">
      {icons.map(([value, label, icon]) => (
        <button
          key={value}
          aria-label={label}
          data-mode={value}
          aria-pressed={mode === value}
          onClick={() => {
            setMode(value);
            try {
              localStorage.setItem("wired-theme", value);
            } catch {
              /* Keep this page usable without storage. */
            }
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {icon}
          </svg>
        </button>
      ))}
    </div>
  );
}

const menus = [
  {
    id: "assets",
    label: "3D Assets",
    items: [
      {
        group: "Preview gallery",
        title: "Browse asset packs",
        href: "/asset-packs",
      },
      { group: "Latest releases", title: "What’s new", href: "/asset-packs?view=new" },
      { group: "Downloads", title: "Model library", href: "/3d-models" },
    ],
  },
  {
    id: "youtube",
    label: "YouTube",
    items: [
      {
        group: "Main channel",
        title: "Learning the Wires",
        href: links.youtube,
      },
      {
        group: "Second channel",
        title: "Wired Workshop",
        href: links.workshop,
      },
    ],
  },
];

export default function Nav({ path }: { path: string }) {
  const [expanded, expand] = useState(false);
  const [menu, show] = useState(location.hash === "#wires" ? "youtube" : "");
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const nav = useRef<HTMLElement>(null);
  function close() {
    show("");
    expand(false);
  }
  useEffect(() => {
    function outside(event: Event) {
      if (!header.current?.contains(event.target as Node)) close();
    }
    const mobile = matchMedia("(max-width:860px)");
    if (location.hash === "#wires" && mobile.matches) expand(true);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    mobile.addEventListener("change", close);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      mobile.removeEventListener("change", close);
    };
  }, []);
  return (
    <header
      className="mast"
      ref={header}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        if (menu) {
          header.current
            ?.querySelector<HTMLButtonElement>('[aria-controls="' + menu + '"]')
            ?.focus();
          show("");
        } else if (expanded) {
          close();
          toggle.current?.focus();
        }
      }}
    >
      <div className="wrap bar">
        <a className="brand" href="/" aria-label="Wired Up Studios home">
          <svg aria-hidden="true">
            <use href="#bolt" />
          </svg>
          WIRED UP
        </a>
        <nav
          className={expanded ? "links open" : "links"}
          id="links"
          ref={nav}
          aria-label="Main"
          onClick={(e) => {
            if ((e.target as Element).closest("a")) close();
          }}
        >
          {[
            ["/", "Home"],
            ["/games", "Games"],
            ["/mods", "Mods"],
          ].map(([href, label]) => (
            <a
              key={href}
              href={href}
              aria-current={path === href ? "page" : undefined}
            >
              {label}
            </a>
          ))}
          {menus.map((m) => (
            <div
              key={m.id}
              className="dropdown"
              onBlur={(e) => {
                if (
                  menu === m.id &&
                  e.relatedTarget &&
                  !e.currentTarget.contains(e.relatedTarget)
                )
                  show("");
              }}
            >
              <button
                type="button"
                className="menu-trigger"
                aria-expanded={menu === m.id}
                aria-controls={m.id}
                aria-current={
                  m.id === "assets" &&
                  (path === "/3d-models" || path.startsWith("/asset-packs"))
                    ? "location"
                    : undefined
                }
                onClick={() => show(menu === m.id ? "" : m.id)}
              >
                {m.label}
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m4 8 8 8 8-8" />
                </svg>
              </button>
              <div className="menu" id={m.id} hidden={menu !== m.id}>
                {m.items.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    target={m.id === "youtube" ? "_blank" : undefined}
                    rel="noreferrer"
                  >
                    <small>{item.group}</small>
                    {item.title}
                    <svg className="arrow">
                      <use href="#arrow" />
                    </svg>
                  </a>
                ))}
              </div>
            </div>
          ))}
          <a href="#contact">Contact</a>
        </nav>
        <Appearance />
        <button
          ref={toggle}
          className="nav-toggle"
          aria-controls="links"
          aria-expanded={expanded}
          aria-label={expanded ? "Close menu" : "Open menu"}
          onClick={() => {
            show("");
            expand(!expanded);
            if (!expanded)
              requestAnimationFrame(() =>
                nav.current?.querySelector("a")?.focus({ preventScroll: true }),
              );
          }}
        >
          <svg viewBox="0 0 24 24">
            <path
              d={expanded ? "M4 4l16 16M20 4 4 20" : "M3 5h18M3 12h18M3 19h18"}
            />
          </svg>
        </button>
      </div>
    </header>
  );
}
