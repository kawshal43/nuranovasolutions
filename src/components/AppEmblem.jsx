import "./AppEmblem.css";
import ResponsiveImage from "./ResponsiveImage";

export default function AppEmblem({ slug, size = "md" }) {
  const cls = `app-emblem app-emblem--${slug} app-emblem--${size}`;

  if (slug === "haara") {
    return (
      <div className={cls} aria-hidden="true">
        <img
          className="app-emblem-logo"
          src="/apps/haara/haara-logo.png"
          srcSet="/apps/haara/haara-logo-256.png 256w, /apps/haara/haara-logo.png 512w"
          sizes="66px"
          width="512"
          height="512"
          alt=""
          draggable={false}
          decoding="async"
        />
      </div>
    );
  }

  if (slug === "nova-cap") {
    return (
      <div className={cls} aria-hidden="true">
        <ResponsiveImage className="app-emblem-logo" src="/apps/nova-cap/nova-cap-logo.png" alt="" width={1672} height={941} sizes="140px" draggable={false} />
      </div>
    );
  }

  if (slug === "vps-manager") {
    return (
      <div className={cls} aria-hidden="true">
        <img className="app-emblem-logo" src="/apps/vps-manager/vps-manager-logo.svg" width={256} height={256} alt="" draggable={false} decoding="async" />
      </div>
    );
  }

  return (
    <div className={cls} aria-hidden="true">
      <svg viewBox="0 0 36 36" fill="none">
        <rect
          x="4"
          y="4"
          width="28"
          height="28"
          rx="8"
          stroke="currentColor"
          strokeOpacity="0.32"
          strokeWidth="1.8"
        />
        <path
          d="M11 10.5v15M25 10.5v15M11 18h14"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <circle cx="25" cy="10.5" r="2.6" fill="#67e8f9" />
      </svg>
    </div>
  );
}
