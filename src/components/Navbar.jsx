import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  getCurrentUser,
  logoutUser,
  resolveApiAssetUrl,
} from "../lib/educationApi";
import { serviceCatalog } from "../data/services";
import "./Navbar.css";
import ResponsiveImage from "./ResponsiveImage";
import { serviceRecaps } from "../data/serviceRecaps";
import { ACCOUNTS_ENABLED } from "../config/features";

const ITEMS = [
  { name: "Home", id: "home", icon: "home" },
  { name: "Services", id: "service-page", icon: "services" },
  { name: "Free Apps", id: "apps", route: "/apps", icon: "grid" },
  { name: "About Us", id: "about", icon: "about" },
  { name: "Contact", id: "contact", icon: "contact" },
];
const CONTACT_TARGETS = {
  "software-development-web-solutions": "sx-enquiry",
  "design-creative-media": "sx-enquiry",
  "photography-services": "bloom-enquiry",
  "video-production-editing": serviceRecaps["video-production-editing"].enquiryTarget,
};
const reduceMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const mobileViewport = () => window.matchMedia("(max-width: 1023px)").matches;
const headerBottomPosition = (element) => element
  ? (parseFloat(getComputedStyle(element).top) || 0) + element.offsetHeight
  : 90;

function getInitials(user) {
  return (user?.fullName || user?.username || "NN")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function NavIcon({ name }) {
  const paths = {
    back: <path d="m14 5-7 7 7 7" />,
    home: <><path d="m3 10 9-7 9 7v11H3Z" /><path d="M9 21v-8h6v8" /></>,
    services: (
      <>
        <rect x="3" y="7" width="18" height="14" rx="2" />
        <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v3h4v-3" />
      </>
    ),
    about: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7h.01" /></>,
    contact: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 6 9 7 9-7" /></>,
    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
      </>
    ),
    moon: <path d="M20.5 14a8.5 8.5 0 0 1-10.6-10.5A8.5 8.5 0 1 0 20.5 14Z" />,
    close: <path d="m6 6 12 12M6 18 18 6" />,
    arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
    profile: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 22v-2a8 8 0 0 1 16 0v2" />
      </>
    ),
    settings: (
      <>
        <path d="m10 3-1 3-3 1-3 3 2 2-1 4 4 1 2 4h4l2-4 4-1-1-4 2-2-3-3-3-1-1-3Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
    help: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M9.5 9a2.5 2.5 0 1 1 3.8 2.1c-.8.4-1.3 1-1.3 2.4M12 17h.01" />
      </>
    ),
    logout: (
      <>
        <path d="M10 3H4v18h6M9 12h12m-4-4 4 4-4 4" />
      </>
    ),
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="2" />
        <rect x="14" y="3" width="7" height="7" rx="2" />
        <rect x="3" y="14" width="7" height="7" rx="2" />
        <rect x="14" y="14" width="7" height="7" rx="2" />
      </>
    ),
  };
  return (
    <svg
      className="nav-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] || paths.arrow}
    </svg>
  );
}

export default function Navbar({ theme, onToggleTheme }) {
  const location = useLocation();
  const navigate = useNavigate();
  const isAppsPage = location.pathname === "/apps" || location.pathname.startsWith("/apps/");
  const slug = location.pathname.startsWith("/services/") ? location.pathname.split("/")[2] : null;
  const currentService = serviceCatalog.find(
    (service) => service.slug === slug,
  );
  const localContact = CONTACT_TARGETS[slug];
  const [active, setActive] = useState(() =>
    isAppsPage ? "apps" : location.pathname === "/" ? "home" : "service-page",
  );
  const [hovered, setHovered] = useState(null);
  const [focused, setFocused] = useState(null);
  const [pillStyle, setPillStyle] = useState({ opacity: 0 });
  const [scrolled, setScrolled] = useState(false);
  const [scrollHidden, setScrollHidden] = useState(false);
  const [headerSpace, setHeaderSpace] = useState(100);
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountPosition, setAccountPosition] = useState({
    top: 90,
    right: 20,
  });
  const [user, setUser] = useState(null);
  const [logoutPending, setLogoutPending] = useState(false);
  const [accountError, setAccountError] = useState("");
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const header = useRef(null);
  const track = useRef(null);
  const anchors = useRef({});
  const lens = useRef(null);
  const accountTrigger = useRef(null);
  const accountPopup = useRef(null);
  const pendingScroll = useRef(null);
  const focusAfterNavigation = useRef(false);
  const sessionRequest = useRef(0);
  const lightFrame = useRef(null);
  const visiblePill = focused || hovered || active;

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return undefined;
    const update = () => {
      const editing = document.activeElement?.matches('input, textarea, select, [contenteditable="true"]');
      setKeyboardOpen(Boolean(editing && window.innerHeight - viewport.height > 120));
    };
    viewport.addEventListener("resize", update);
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", update);
    return () => {
      viewport.removeEventListener("resize", update);
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", update);
    };
  }, []);

  const loadSession = useCallback(async () => {
    if (!ACCOUNTS_ENABLED) return;
    const request = ++sessionRequest.current;
    try {
      const result = await getCurrentUser();
      if (request === sessionRequest.current) setUser(result);
    } catch (error) {
      if (error.status === 401 && request === sessionRequest.current)
        setUser(null);
    }
  }, []);

  useEffect(() => {
    if (!ACCOUNTS_ENABLED) return undefined;
    loadSession();
    window.addEventListener("nuranova-auth-changed", loadSession);
    return () => {
      sessionRequest.current += 1;
      window.removeEventListener("nuranova-auth-changed", loadSession);
    };
  }, [loadSession]);

  const measure = useCallback(() => {
    if (!header.current) return;
    const bottom = headerBottomPosition(header.current);
    setHeaderSpace(Math.ceil(bottom + 12));
    const selected = anchors.current[visiblePill];
    if (!selected || !track.current || mobileViewport()) {
      setPillStyle({ opacity: 0 });
      return;
    }
    const item = selected.getBoundingClientRect(),
      container = track.current.getBoundingClientRect();
    setPillStyle({
      left: item.left - container.left,
      top: item.top - container.top,
      width: item.width,
      height: item.height,
      opacity: 1,
    });
  }, [visiblePill]);

  useEffect(() => {
    let lastY = Math.max(0, window.scrollY), distance = 0, direction = 0, frame;
    setScrollHidden(false);
    const update = () => {
      frame = null;
      const maximum = Math.max(0, document.documentElement.scrollHeight - innerHeight);
      const y = Math.min(maximum, Math.max(0, window.scrollY));
      const delta = y - lastY;
      lastY = y;
      const navigating = pendingScroll.current && performance.now() < pendingScroll.current.until;
      if (y <= 40 || accountOpen || navigating || header.current?.querySelector(":focus-visible")) {
        distance = 0;
        direction = 0;
        setScrollHidden(false);
        return;
      }
      if (!delta) return;
      const nextDirection = Math.sign(delta);
      distance = nextDirection === direction ? distance + Math.abs(delta) : Math.abs(delta);
      direction = nextDirection;
      if (distance >= 14) {
        setScrollHidden(direction > 0);
        distance = 0;
      }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    window.addEventListener("scroll", schedule, { passive: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", schedule); };
  }, [location.key, accountOpen]);

  useLayoutEffect(() => {
    const observer = new ResizeObserver(measure);
    observer.observe(header.current);
    observer.observe(track.current);
    Object.values(anchors.current).forEach((anchor) =>
      observer.observe(anchor),
    );
    let disposed = false;
    document.fonts?.ready.then(() => {
      if (!disposed) measure();
    });
    const frame = requestAnimationFrame(measure);
    return () => {
      disposed = true;
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [measure, theme, user]);

  useEffect(() => {
    if (reduceMotion()) return;
    const animation = lens.current?.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(1.065,.94)", offset: 0.3 },
        { transform: "scale(.99,1.02)", offset: 0.7 },
        { transform: "scale(1)" },
      ],
      { duration: 540, easing: "cubic-bezier(.22,.8,.25,1)" },
    );
    return () => animation?.cancel();
  }, [visiblePill]);

  useEffect(() => {
    let frame;
    const update = () => {
      frame = null;
      setScrolled(window.scrollY > 24);
      if (
        pendingScroll.current &&
        performance.now() < pendingScroll.current.until
      )
        return;
      pendingScroll.current = null;
      const barBottom = headerBottomPosition(header.current);
      const probe =
        window.scrollY + barBottom + Math.min(180, window.innerHeight * 0.22);
      if (location.pathname === "/") {
        let next = "home";
        for (const item of ITEMS) {
          if (item.route) continue;
          const element = document.getElementById(item.id);
          if (
            element &&
            element.getBoundingClientRect().top + window.scrollY <= probe
          )
            next = item.id;
        }
        setActive(next);
      } else if (isAppsPage) {
        setActive("apps");
      } else if (currentService) {
        const contact = localContact && document.getElementById(localContact);
        const bounds = (
          contact?.closest("section") || contact
        )?.getBoundingClientRect();
        setActive(
          bounds &&
            bounds.top <= barBottom + 180 &&
            bounds.bottom >= barBottom + 24
            ? "contact"
            : "service-page",
        );
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const interrupt = () => {
      pendingScroll.current = null;
      schedule();
    };
    const interruptWithKeyboard = (event) => {
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) interrupt();
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("wheel", interrupt, { passive: true });
    window.addEventListener("touchstart", interrupt, { passive: true });
    window.addEventListener("keydown", interruptWithKeyboard);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("wheel", interrupt);
      window.removeEventListener("touchstart", interrupt);
      window.removeEventListener("keydown", interruptWithKeyboard);
    };
  }, [location.pathname, currentService, localContact, isAppsPage]);

  useEffect(() => {
    setAccountOpen(false);
    setHovered(null);
    setFocused(null);
    pendingScroll.current = null;
    const id = location.hash.slice(1);
    const isHomeTarget =
      location.pathname === "/" && ITEMS.some((item) => !item.route && item.id === id);
    const isLocalTarget = localContact && id === localContact;
    if (!isHomeTarget && !isLocalTarget) {
      focusAfterNavigation.current = false;
      return undefined;
    }
    let frame, settleTimer;
    const observer = new MutationObserver(() => {
      if (!frame) frame = requestAnimationFrame(() => { frame = null; position(); });
    });
    const position = () => {
      const element = document.getElementById(id);
      if (!element) return;
      observer.disconnect();
      const target = isLocalTarget
        ? element.closest("section") || element
        : element;
      const barBottom = headerBottomPosition(header.current) +
        (mobileViewport() && isLocalTarget ? document.querySelector(".sx-jumpnav,.bc-jumpnav")?.offsetHeight || 0 : 0);
      const max = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      const top = Math.min(
        max,
        Math.max(
          0,
          target.getBoundingClientRect().top + window.scrollY - barBottom - 16,
        ),
      );
      setActive(isLocalTarget ? "contact" : id);
      pendingScroll.current = {
        until: performance.now() + (reduceMotion() ? 80 : 1400),
      };
      window.scrollTo({ top, behavior: reduceMotion() ? "instant" : "smooth" });
      settleTimer = window.setTimeout(() => {
        pendingScroll.current = null;
        window.dispatchEvent(new Event("scroll"));
      }, reduceMotion() ? 100 : 1500);
      if (focusAfterNavigation.current) {
        const heading = target.querySelector("h1,h2,h3") || target;
        heading.setAttribute("tabindex", "-1");
        heading.focus({ preventScroll: true });
        focusAfterNavigation.current = false;
      }
    };
    observer.observe(document.getElementById("root"), { childList: true, subtree: true });
    frame = requestAnimationFrame(() => { frame = null; position(); });
    return () => { observer.disconnect(); cancelAnimationFrame(frame); clearTimeout(settleTimer); };
  }, [location.key, location.pathname, location.hash, localContact]);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 1023px)");
    const onChange = () => {
      setAccountOpen(false);
      requestAnimationFrame(measure);
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [measure]);


  useLayoutEffect(() => {
    if (!accountOpen || !accountTrigger.current) return undefined;
    const place = () => {
      const rect = accountTrigger.current.getBoundingClientRect();
      const popupWidth = Math.min(296, window.innerWidth - 24);
      setAccountPosition({
        top: Math.ceil(
          headerBottomPosition(header.current) + 12,
        ),
        right: Math.max(12, Math.min(window.innerWidth - rect.right, window.innerWidth - popupWidth - 12)),
      });
    };
    place();
    const frame = requestAnimationFrame(() =>
      accountPopup.current?.querySelector('[role="menuitem"]')?.focus(),
    );
    window.addEventListener("resize", place);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", place);
    };
  }, [accountOpen]);

  useEffect(() => {
    if (!accountOpen) return undefined;
    const outside = (event) => {
      if (
        !accountPopup.current?.contains(event.target) &&
        !accountTrigger.current?.contains(event.target)
      )
        setAccountOpen(false);
    };
    const keyboard = (event) => {
      if (event.key === "Escape") {
        setAccountOpen(false);
        accountTrigger.current?.focus();
      }
      if (event.key === "Tab") {
        accountTrigger.current?.focus();
        setAccountOpen(false);
        return;
      }
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const options = [
        ...accountPopup.current.querySelectorAll('[role="menuitem"]'),
      ];
      const index = options.indexOf(document.activeElement);
      const next =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? options.length - 1
            : (index + (event.key === "ArrowDown" ? 1 : -1) + options.length) %
              options.length;
      options[next]?.focus();
    };
    document.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", keyboard);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", keyboard);
    };
  }, [accountOpen]);

  useEffect(() => () => cancelAnimationFrame(lightFrame.current), []);

  const hrefFor = (item) =>
    item.route || (item.id === "contact" && localContact
      ? location.pathname + location.search + "#" + localContact
      : "/#" + item.id);
  const go = (event, href) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    setAccountOpen(false);
    setHovered(null);
    setFocused(null);
    focusAfterNavigation.current = true;
    const url = new URL(href, window.location.origin);
    navigate({ pathname: url.pathname, search: url.search, hash: url.hash });
  };
  const onLightMove = (event) => {
    if (event.pointerType === "touch" || reduceMotion()) return;
    const rect = event.currentTarget.getBoundingClientRect(),
      x = event.clientX - rect.left,
      y = event.clientY - rect.top;
    cancelAnimationFrame(lightFrame.current);
    lightFrame.current = requestAnimationFrame(() => {
      header.current?.style.setProperty(
        "--glass-light-x",
        ((x / rect.width) * 100).toFixed(2) + "%",
      );
      header.current?.style.setProperty(
        "--glass-light-y",
        ((y / rect.height) * 100).toFixed(2) + "%",
      );
    });
  };
  const accountNavigate = (url) => {
    setAccountOpen(false);
    navigate(url);
  };
  const logout = async () => {
    if (logoutPending) return;
    setLogoutPending(true);
    setAccountError("");
    try {
      await logoutUser();
      sessionRequest.current += 1;
      setUser(null);
      setAccountOpen(false);
      window.dispatchEvent(new Event("nuranova-auth-changed"));
      navigate("/#home");
    } catch {
      setAccountError("We couldn’t sign you out. Please try again.");
    } finally {
      setLogoutPending(false);
    }
  };
  const avatar = resolveApiAssetUrl(user?.avatarUrl);

  return (
    <>
      <svg
        className="nav-glass-defs"
        width="0"
        height="0"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <filter
            id="nn-glass-refraction"
            x="0%"
            y="0%"
            width="100%"
            height="100%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.014 0.025"
              numOctaves="1"
              seed="8"
              result="glass-noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="glass-noise"
              scale="12"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>
      <div
        className="navbar-spacer"
        style={{ height: headerSpace }}
        aria-hidden="true"
      />
      <header
        ref={header}
        className="navbar"
        data-scrolled={scrolled}
        data-scroll-hidden={scrollHidden}
        data-active-section={active}
        data-service={Boolean(currentService)}
        onPointerMove={onLightMove}
        onFocusCapture={() => setScrollHidden(false)}
      >
        <div className="navbar-glass" aria-hidden="true" />
        <div className="navbar-container">
          {currentService && (
            <div className="mobile-page-context">
              <a href="/#service-page" onClick={(event) => go(event, "/#service-page")} aria-label="Back to services">
                <NavIcon name="back" />
              </a>
              <span>{serviceRecaps[slug]?.mobileTitle || currentService.title}</span>
            </div>
          )}
          <a
            className="brand"
            href="/#home"
            onClick={(event) => go(event, "/#home")}
            aria-label="NuraNova home"
          >
            <ResponsiveImage
              src="/Logo.PNG"
              sizes="32px"
              loading="eager"
              alt=""
              className="brand-logo"
              width="32"
              height="40"
            />
            <span className="brand-text">
              <span className="brand-main">NuraNova</span>
              <span className="brand-sub">SOLUTIONS</span>
            </span>
          </a>
          <nav className="desktop-nav" aria-label="Main navigation">
            <div
              className="nav-track"
              ref={track}
              onPointerLeave={() => setHovered(null)}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget))
                  setFocused(null);
              }}
            >
              <span className="nav-pill" style={pillStyle} aria-hidden="true">
                <span className="nav-pill-core" ref={lens} />
              </span>
              <ul className="nav-links">
                {ITEMS.map((item) => (
                  <li key={item.id}>
                    <a
                      ref={(node) => {
                        if (node) anchors.current[item.id] = node;
                      }}
                      href={hrefFor(item)}
                      aria-current={active === item.id ? "location" : undefined}
                      className={active === item.id ? "active" : ""}
                      onPointerEnter={() => setHovered(item.id)}
                      onFocus={() => setFocused(item.id)}
                      onClick={(event) => go(event, hrefFor(item))}
                    >
                      {item.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </nav>
          <div className="navbar-actions">
            <button
              type="button"
              className="theme-toggle nav-glass-button"
              aria-label={
                theme === "dark"
                  ? "Switch to light mode"
                  : "Switch to dark mode"
              }
              onClick={onToggleTheme}
            >
              <span className="theme-toggle-orb">
                <NavIcon name={theme === "dark" ? "moon" : "sun"} />
              </span>
            </button>
            {ACCOUNTS_ENABLED && user && (
              <button
                ref={accountTrigger}
                type="button"
                className="navbar-account-trigger nav-glass-button"
                aria-label={
                  "Account menu for " + (user.fullName || user.username)
                }
                aria-haspopup="menu"
                aria-controls={accountOpen ? "nn-account-menu" : undefined}
                aria-expanded={accountOpen}
                onClick={() => {
                  setAccountError("");
                  setAccountOpen((value) => !value);
                }}
              >
                <span className="navbar-account-avatar" aria-hidden="true">
                  {avatar ? <img src={avatar} alt="" /> : getInitials(user)}
                </span>
              </button>
            )}

          </div>
        </div>
      </header>

      <nav className="mobile-bottom-nav" aria-label="Mobile navigation" data-keyboard-open={keyboardOpen}>
        {ITEMS.map((item) => (
          <a
            key={item.id}
            href={hrefFor(item)}
            aria-current={active === item.id ? "location" : undefined}
            onClick={(event) => go(event, hrefFor(item))}
          >
            <NavIcon name={item.icon} />
            <span>{item.id === "about" ? "About" : item.id === "apps" ? "Apps" : item.name}</span>
          </a>
        ))}
      </nav>

      {ACCOUNTS_ENABLED && user && accountOpen && (
        <div
          ref={accountPopup}
          className="navbar-account-menu"
          style={{ ...accountPosition, "--account-panel-top": accountPosition.top + "px" }}
        >
          <div className="navbar-account-menu-head">
            <span className="navbar-account-avatar" aria-hidden="true">
              {getInitials(user)}
            </span>
            <div>
              <strong>{user.fullName || user.username}</strong>
              <span>
                {user.role === "ADMIN" ? "Administrator" : "Your account"}
              </span>
            </div>
            <button
              className="nav-panel-close"
              type="button"
              aria-label="Close account menu"
              onClick={() => {
                setAccountOpen(false);
                accountTrigger.current?.focus();
              }}
            >
              <NavIcon name="close" />
            </button>
          </div>
          <div id="nn-account-menu" role="menu" aria-label="Account options">
            <button
              role="menuitem"
              type="button"
              className="navbar-account-item"
              onClick={() =>
                accountNavigate(
                  "/services/education-tutorials?panel=profile&tab=information",
                )
              }
            >
              <NavIcon name="profile" />
              Go to profile
            </button>
            {user.role === "ADMIN" && (
              <>
                <button
                  role="menuitem"
                  type="button"
                  className="navbar-account-item"
                  onClick={() =>
                    accountNavigate(
                      "/services/education-tutorials?workspace=admin",
                    )
                  }
                >
                  <NavIcon name="grid" />
                  Admin Panel
                </button>
                <button
                  role="menuitem"
                  type="button"
                  className="navbar-account-item"
                  onClick={() =>
                    accountNavigate(
                      "/services/education-tutorials?workspace=learn",
                    )
                  }
                >
                  <NavIcon name="grid" />
                  Learner View
                </button>
              </>
            )}
            <button
              role="menuitem"
              type="button"
              className="navbar-account-item"
              onClick={() =>
                accountNavigate(
                  "/services/education-tutorials?panel=profile&tab=password",
                )
              }
            >
              <NavIcon name="settings" />
              Settings
            </button>
            <button
              role="menuitem"
              type="button"
              className="navbar-account-item"
              onClick={(event) => go(event, hrefFor(ITEMS.find((item) => item.id === "contact")))}
            >
              <NavIcon name="help" />
              Help
            </button>
            <button
              role="menuitem"
              type="button"
              className="navbar-account-item is-danger"
              disabled={logoutPending}
              onClick={logout}
            >
              <NavIcon name="logout" />
              {logoutPending ? "Signing out…" : "Log Out"}
            </button>
          </div>
          {accountError && (
            <p className="navbar-account-error" role="alert">
              {accountError}
            </p>
          )}
        </div>
      )}
    </>
  );
}
