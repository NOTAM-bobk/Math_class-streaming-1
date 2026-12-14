import { useEffect, useRef, useState } from "react";
import { ExternalLinkIcon, XIcon } from "./Icons.jsx";
import {
  BookmarkLineIcon,
  SearchLineIcon,
  SettingsLineIcon,
  ShieldLineIcon,
  ShuffleLineIcon,
} from "./NavIcons.jsx";
import { triggerPanic, usePanicShortcut } from "./PanicButton.jsx";
import { useIsWideScreen } from "../lib/useIsWideScreen.js";

// The top bar, same as the games site: the network's sites as round logo
// buttons on the left, search in the middle, actions and panic on the right.
// Every logo opens the same apps menu, so a mirror is always one tap away.

const GAMES_LINKS = [
  {
    label: "games.mathclass.uk",
    href: "https://games.mathclass.uk",
    note: "Games site",
  },
  {
    label: "poly2.benlaunches.icu",
    href: "https://poly2.benlaunches.icu",
    note: "Games mirror",
  },
  {
    label: "games.base31.org",
    href: "https://games.base31.org",
    note: "Games mirror",
  },
];

// Same list and order as the games site's header.
const NETWORK_SITES = [
  {
    id: "games",
    label: "Unblocked games",
    href: "https://games.mathclass.uk",
    logo: "/images/network/games.svg",
    menu: GAMES_LINKS,
  },
  {
    id: "movies",
    label: "Unblocked movies",
    href: "https://watch.benlaunches.icu",
    logo: "/images/network/movies.png",
    current: true,
    menu: [
      { label: "watch.benlaunches.icu", href: "https://watch.benlaunches.icu" },
      { label: "videos.mathclass.uk", href: "https://videos.mathclass.uk" },
    ],
  },
  {
    id: "chat",
    label: "Chat",
    href: "https://chat.mathclass.uk",
    logo: "/images/network/chat.svg",
  },
  {
    id: "proxy",
    label: "Web proxy",
    href: "https://browse.benlaunches.icu",
    logo: "/images/network/proxy.svg",
    menu: [
      { label: "browse.benlaunches.icu", href: "https://browse.benlaunches.icu", note: "v1 proxy" },
      { label: "studyorbit.benlaunches.icu", href: "https://studyorbit.benlaunches.icu", note: "v2 proxy" },
      { label: "browse.mathclass.uk", href: "https://browse.mathclass.uk", note: "v1 proxy" },
    ],
  },
  {
    id: "chatgpt",
    label: "ChatGPT",
    href: "https://chatgpt.benlaunches.icu",
    logo: "/images/network/chatgpt.svg",
  },
];

const hostOf = (href) => String(href || "").replace(/^https?:\/\//, "").replace(/\/+$/, "");

// The clicked app first, then the games mirrors, then the rest of the network.
function sectionsFor(site) {
  const sections = [];
  if (site.menu?.length) {
    sections.push({ title: "This app", items: site.menu });
  }
  if (site.id !== "games") {
    sections.push({ title: "Mathclass games", items: GAMES_LINKS });
  }
  sections.push({
    title: "Network apps",
    items: NETWORK_SITES.filter((item) => item.id !== site.id).map((item) => ({
      label: item.label,
      href: item.href,
      note: hostOf(item.href),
    })),
  });
  return sections;
}

function AppsMenu({ site, onClose }) {
  const sections = sectionsFor(site);
  return (
    <div className="site-menu" role="menu" aria-label="Mathclass apps">
      <div className="site-menu-head">
        <img src={site.logo} alt="" aria-hidden="true" />
        <p className="site-menu-title">
          <strong>{site.label}</strong>
          <small>{hostOf(site.href)}</small>
        </p>
        <a
          className="site-menu-open"
          href={site.href}
          target="_blank"
          rel="noreferrer"
          onClick={onClose}
        >
          Open
          <ExternalLinkIcon />
        </a>
        <button
          type="button"
          className="site-menu-close"
          aria-label="Close apps menu"
          onClick={onClose}
        >
          <XIcon />
        </button>
      </div>

      <div className="site-menu-scroll">
        {sections.map((section) => (
          <div className="site-menu-group" role="group" aria-label={section.title} key={section.title}>
            <p className="site-menu-label">{section.title}</p>
            {section.items.map((item, index) => (
              <a
                key={`${section.title}-${item.href}`}
                role="menuitem"
                className={`site-menu-link${item.href === site.href ? " is-current" : ""}`}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                style={{ "--i": index }}
                onClick={onClose}
              >
                <span>{item.label}</span>
                {item.note ? <small>{item.note}</small> : null}
              </a>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function TopBar({
  query,
  inputRef,
  onQueryChange,
  onSubmit,
  onClear,
  onExitSearch,
  onOpenSearch,
  onHome,
  onSurprise,
  surprising = false,
  onWatchlist,
  watchCount = 0,
  onSettings,
}) {
  usePanicShortcut();
  // Tablets in portrait still have room for the field; only phones fold it
  // away behind the search icon.
  const inlineSearch = useIsWideScreen("(min-width: 720px)");

  const [openId, setOpenId] = useState(null);
  const sitesRef = useRef(null);
  const openSite = NETWORK_SITES.find((site) => site.id === openId) || null;

  useEffect(() => {
    if (!openSite) return undefined;
    const onPointerDown = (event) => {
      if (sitesRef.current && !sitesRef.current.contains(event.target)) {
        setOpenId(null);
      }
    };
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      setOpenId((value) => {
        if (!value) return value;
        sitesRef.current
          ?.querySelector(`.site-btn[data-site="${value}"]`)
          ?.focus();
        return null;
      });
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openSite]);

  const handleKeyDown = (event) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    if (query) onClear();
    else {
      onExitSearch?.();
      event.currentTarget.blur();
    }
  };

  return (
    <header className="topbar solid-panel">
      <nav className="topbar-sites" aria-label="math_class:network" ref={sitesRef}>
        {NETWORK_SITES.map((site) => (
          <button
            key={site.id}
            type="button"
            data-site={site.id}
            className={`site-btn${site.current ? " is-current" : ""}${
              openId === site.id ? " is-open" : ""
            }`}
            onClick={() => setOpenId((value) => (value === site.id ? null : site.id))}
            aria-label={`${site.label} — open apps menu`}
            aria-haspopup="menu"
            aria-expanded={openId === site.id}
            title={`${site.label} — apps`}
          >
            <img src={site.logo} alt="" aria-hidden="true" draggable={false} />
          </button>
        ))}
        {openSite ? <AppsMenu site={openSite} onClose={() => setOpenId(null)} /> : null}
      </nav>

      {inlineSearch ? (
        <form
          className="topbar-search"
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit(query);
          }}
        >
          <label htmlFor="topbar-search-input" className="sr-only">
            Search movies, shows and actors
          </label>
          <SearchLineIcon className="topbar-search-icon" />
          <input
            id="topbar-search-input"
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search movies, shows, actors"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
          />
          {query ? (
            <button
              type="button"
              className="topbar-search-clear"
              aria-label="Clear search"
              onClick={() => {
                onClear();
                inputRef?.current?.focus();
              }}
            >
              <XIcon />
            </button>
          ) : (
            <kbd className="topbar-kbd" aria-hidden="true">/</kbd>
          )}
        </form>
      ) : null}

      <div className="topbar-actions">
        {!inlineSearch ? (
          <button type="button" className="icon-btn" aria-label="Search" onClick={onOpenSearch}>
            <SearchLineIcon />
          </button>
        ) : null}
        <button
          type="button"
          className={`icon-btn${surprising ? " is-busy" : ""}`}
          aria-label="Surprise me: open a random popular title"
          title="Surprise me"
          onClick={onSurprise}
          disabled={surprising}
        >
          <ShuffleLineIcon />
        </button>
        {inlineSearch ? (
          <button
            type="button"
            className="icon-btn"
            aria-label="Watchlist"
            title="Watchlist"
            onClick={onWatchlist}
          >
            <BookmarkLineIcon />
          </button>
        ) : null}
        <button type="button" className="icon-btn" aria-label="Settings" title="Settings" onClick={onSettings}>
          <SettingsLineIcon />
        </button>
        <button
          type="button"
          className="icon-btn is-panic"
          title="Panic: press ] anywhere to leave this site instantly"
          aria-keyshortcuts="]"
          aria-label="Panic: leave this site"
          onClick={triggerPanic}
        >
          <ShieldLineIcon />
        </button>
      </div>
    </header>
  );
}
