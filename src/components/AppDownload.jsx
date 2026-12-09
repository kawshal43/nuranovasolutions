import { useState } from "react";
import { Link } from "react-router-dom";
import { OFFICIAL_COMPANY_LINKS } from "../data/apps";
import "./AppProducts.css";

export default function AppDownload({ app }) {
  const [copiedHash, setCopiedHash] = useState("");
  const [copyError, setCopyError] = useState("");
  const updateLink = OFFICIAL_COMPANY_LINKS.find(
    (link) => link.brand === "Nuranova Solutions" && link.url.includes("facebook.com"),
  );

  async function copyChecksum() {
    try {
      await navigator.clipboard.writeText(app.download.sha256);
      setCopiedHash(app.download.sha256);
      setCopyError("");
    } catch {
      setCopyError("Copy is unavailable. You can select and copy the checksum below.");
    }
  }

  if (app.status !== "available") {
    return (
      <div className="product-download product-download-upcoming">
        <span className="product-release-label">Coming soon · Free release</span>
        <a className="product-button product-button-primary" href={updateLink.url} target="_blank" rel="noopener noreferrer">
          Follow {app.name} updates <span aria-hidden="true">↗</span>
        </a>
        <p className="product-release-note">The installer will be available here when {app.name} is ready for public release.</p>
      </div>
    );
  }

  return (
    <div className="product-download">
      <a className="product-button product-button-primary" href={app.download.url} download={app.download.fileName}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3v12m-4-4 4 4 4-4M4 17v4h16v-4" />
        </svg>
        Download test build
      </a>
      <span className="product-download-meta">v{app.version} · {app.platform} · {app.download.sizeLabel}</span>
      <p className="product-release-note"><strong>Unsigned test build.</strong> Windows SmartScreen may show a warning.</p>
      <details className="product-download-details">
        <summary>Release &amp; download details</summary>
        <div>
          <p>{app.statusNotice}</p>
          <dl>
            <div><dt>Updated</dt><dd>{app.updatedAt}</dd></div>
            <div><dt>Installer</dt><dd>{app.download.installerType}</dd></div>
            <div><dt>Requires</dt><dd>{app.runtime}</dd></div>
          </dl>
          <div className="product-checksum">
            <div><strong>SHA-256 checksum</strong><button type="button" onClick={copyChecksum}>{copiedHash === app.download.sha256 ? "Copied" : "Copy"}</button></div>
            <code>{app.download.sha256}</code>
            <span role="status">{copyError || (copiedHash === app.download.sha256 ? "Checksum copied." : "")}</span>
          </div>
          <Link to={`/apps/${app.slug}/guide#install`}>Read the installation guide <span aria-hidden="true">↗</span></Link>
        </div>
      </details>
    </div>
  );
}
