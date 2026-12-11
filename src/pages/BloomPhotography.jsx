import { useEffect, useMemo, useRef, useState } from "react";
import { bloomPhotoCategories } from "../data/bloomPhotography";
import {
  allBloomPackages,
  customPackages,
  finishingOptions,
  formatBloomPrice,
  graduationPackages,
  packageGroups,
  photographyServices,
} from "../data/bloomPackages";
import "./BloomPhotography.css";
import ResponsiveImage from "../components/ResponsiveImage";
import BloomFinishingSlideshow from "../components/BloomFinishingSlideshow";
import useActiveSection from "../hooks/useActiveSection";

const SECTION_IDS = ["bloom-services", "bloom-packages", "bloom-gallery", "bloom-enquiry"];

function BloomIcon({ name, ...props }) {
  const paths = {
    graduation: (
      <>
        <path d="m2 9 10-5 10 5-10 5Z" />
        <path d="M6 11v6c3 3 9 3 12 0v-6M22 9v7" />
      </>
    ),
    group: (
      <>
        <circle cx="9" cy="7" r="3" />
        <path d="M3 21v-4a6 6 0 0 1 12 0v4M17 4a3 3 0 0 1 0 6M21 21v-4a6 6 0 0 0-3-5" />
      </>
    ),
    heart: (
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
    ),
    rings: (
      <>
        <circle cx="8" cy="14" r="6" />
        <circle cx="16" cy="14" r="6" />
        <path d="m13 5 3-3 3 3-3 3Z" />
      </>
    ),
    spark: (
      <>
        <path d="m12 2 2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6Z" />
        <path d="M20 2v4M18 4h4" />
      </>
    ),
    cake: (
      <>
        <path d="M3 21V11h18v10ZM3 15c3 4 3-4 6 0s3-4 6 0 3-4 6 0M7 11V7M12 11V7M17 11V7M7 4v-1M12 4V2M17 4V3" />
      </>
    ),
    video: (
      <>
        <rect x="2" y="5" width="14" height="14" rx="3" />
        <path d="m16 9 6-4v14l-6-4Z" />
      </>
    ),
    camera: (
      <>
        <path d="M4 6h3l2-3h6l2 3h3a2 2 0 0 1 2 2v11H2V8a2 2 0 0 1 2-2Z" />
        <circle cx="12" cy="12" r="4" />
      </>
    ),
    arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
    check: <path d="m5 12 4 4L19 6" />,
    close: <path d="m6 6 12 12M6 18 18 6" />,
    plus: <path d="M12 5v14M5 12h14" />,
  };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {paths[name] || paths.camera}
    </svg>
  );
}

function BloomBrand({ className = "" }) {
  return (
    <span className={"bc-brand " + className}>
      <ResponsiveImage
        className="bc-logo-dark"
        sizes="(max-width: 1023px) 180px, 240px"
        src="/services/bloom-capture/logo-dark.png"
        alt="Bloom Capture"
        width="5000"
        height="1527"
      />
      <ResponsiveImage
        className="bc-logo-light"
        sizes="(max-width: 1023px) 180px, 240px"
        src="/services/bloom-capture/logo-light.png"
        alt="Bloom Capture"
        width="5000"
        height="1527"
      />
    </span>
  );
}

function BloomGallery() {
  const [categoryId, setCategoryId] = useState("shoots");
  const [albumId, setAlbumId] = useState("all");
  const [limit, setLimit] = useState(9);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  const dialog = useRef(null);
  const returnFocus = useRef(null);
  const category = bloomPhotoCategories.find((item) => item.id === categoryId);
  const photos = useMemo(
    () =>
      albumId === "all"
        ? category.images
        : category.albums.find((album) => album.id === albumId).images,
    [category, albumId],
  );

  useEffect(() => {
    const node = dialog.current;
    let oldOverflow;
    const close = () => {
      setViewerOpen(false);
      document.body.style.overflow = oldOverflow ?? "";
      returnFocus.current?.focus();
    };
    const open = () => {
      if (node.open) {
        oldOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
      }
    };
    node.addEventListener("close", close);
    node.addEventListener("bc-open", open);
    return () => {
      node.removeEventListener("close", close);
      node.removeEventListener("bc-open", open);
      if (node.open) document.body.style.overflow = oldOverflow ?? "";
    };
  }, []);

  const openPhoto = (index, trigger) => {
    returnFocus.current = trigger;
    setPhotoIndex(index);
    setViewerOpen(true);
    dialog.current.showModal();
    dialog.current.dispatchEvent(new Event("bc-open"));
  };
  const changeCategory = (id) => {
    setCategoryId(id);
    setAlbumId("all");
    setLimit(9);
  };

  return (
    <section
      className="bc-section bc-gallery"
      id="bloom-gallery"
      aria-labelledby="bc-gallery-title"
    >
      <header className="bc-section-heading" data-bc-reveal>
        <div>
          <span className="bc-eyebrow">Through our lens</span>
          <h2 id="bc-gallery-title">
            Real people.
            <br />
            <span>Beautifully captured.</span>
          </h2>
        </div>
        <p>
          Explore our portrait shoots and graduation stories. Open any
          photograph to see the full frame.
        </p>
      </header>
      <div className="bc-gallery-toolbar">
        <div
          className="bc-segment"
          role="group"
          aria-label="Photography collections"
        >
          {bloomPhotoCategories.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={categoryId === item.id}
              onClick={() => changeCategory(item.id)}
            >
              {item.label}
              <span>{item.images.length}</span>
            </button>
          ))}
        </div>
        <label className="bc-session-select">
          Collection
          <select
            aria-label="Collection"
            value={albumId}
            onChange={(event) => {
              setAlbumId(event.target.value);
              setLimit(9);
            }}
          >
            <option value="all">All sessions</option>
            {category.albums.map((album) => (
              <option key={album.id} value={album.id}>
                {album.label} ({album.images.length})
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="bc-masonry" key={categoryId + albumId}>
        {photos.slice(0, limit).map((photo, index) => (
          <button
            className="bc-photo"
            key={photo.src}
            type="button"
            onClick={(event) => openPhoto(index, event.currentTarget)}
            aria-label={"Open " + photo.alt}
          >
            <ResponsiveImage
              src={photo.src}
              sizes="(max-width: 600px) 46vw, (max-width: 1000px) 30vw, 360px"
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              loading="lazy"
              decoding="async"
            />
            <span className="bc-photo-overlay">
              <span>
                {category.label} <b>{String(index + 1).padStart(2, "0")}</b>
              </span>
              <span className="bc-photo-expand">
                <BloomIcon name="plus" />
              </span>
            </span>
          </button>
        ))}
      </div>
      <div className="bc-gallery-footer">
        <p aria-live="polite">
          {Math.min(limit, photos.length)} of {photos.length} photographs
        </p>
        {limit < photos.length && (
          <button
            type="button"
            className="bc-button bc-button-secondary"
            onClick={() => setLimit((value) => value + 9)}
          >
            Discover more <BloomIcon name="plus" />
          </button>
        )}
      </div>
      <dialog
        className="bc-lightbox"
        ref={dialog}
        aria-label="Bloom Capture photo viewer"
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current.close();
        }}
        onKeyDown={(event) => {
          if (event.key === "Tab") {
            const buttons = event.currentTarget.querySelectorAll("button");
            const first = buttons[0];
            const last = buttons[buttons.length - 1];
            if (event.shiftKey && document.activeElement === first) {
              event.preventDefault();
              last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
              event.preventDefault();
              first.focus();
            }
          }
          if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            event.preventDefault();
            setPhotoIndex(
              (value) =>
                (value +
                  (event.key === "ArrowRight" ? 1 : -1) +
                  photos.length) %
                photos.length,
            );
          }
        }}
      >
        <button
          className="bc-viewer-close"
          type="button"
          onClick={() => dialog.current.close()}
          aria-label="Close photo viewer"
          autoFocus
        >
          <BloomIcon name="close" />
        </button>
        {viewerOpen && <ResponsiveImage src={photos[photoIndex]?.fullSrc} alt={photos[photoIndex]?.alt} sizes="(max-width: 1023px) 95vw, 85vw" loading="eager" />}
        <div className="bc-viewer-controls">
          <button
            type="button"
            onClick={() =>
              setPhotoIndex(
                (value) => (value - 1 + photos.length) % photos.length,
              )
            }
            aria-label="Previous photograph"
          >
            <span aria-hidden="true">←</span>
          </button>
          <span aria-live="polite">
            {photoIndex + 1} / {photos.length}
          </span>
          <button
            type="button"
            onClick={() =>
              setPhotoIndex((value) => (value + 1) % photos.length)
            }
            aria-label="Next photograph"
          >
            <BloomIcon name="arrow" />
          </button>
        </div>
      </dialog>
    </section>
  );
}

function PackageCard({ item, graduation, onChoose }) {
  return (
    <article
      className={
        "bc-package-card " +
        (item.id === "individual" ? "bc-package-featured" : "")
      }
    >
      <div className="bc-package-top">
        <span className="bc-icon-tile">
          <BloomIcon name={item.icon} />
        </span>
        <span className="bc-package-tag">
          {graduation ? "Graduation" : "Custom coverage"}
        </span>
      </div>
      <h3>{item.name}</h3>
      <p className="bc-package-description">{item.description}</p>
      <div className="bc-price">
        <span>{graduation ? "Package price" : "Guide budget"}</span>
        <strong>{formatBloomPrice(item.price)}</strong>
        <small>
          {graduation ? item.unit : "Final price depends on selected services"}
        </small>
      </div>
      {graduation ? (
        <ul>
          {item.features.map((feature) => (
            <li key={feature}>
              <BloomIcon name="check" />
              {feature}
            </li>
          ))}
        </ul>
      ) : (
        <div className="bc-custom-inclusions">
          <span>
            {item.id === "videography"
              ? "Production services"
              : "Coverage & finishing options"}
          </span>
          <ul>
            {(item.id === "videography"
              ? ["Video shooting", "Editing", "Colour grading"]
              : [
                  "Unlimited JPG photos",
                  "Retouching & colour grading",
                  "Album design, printing & framing",
                ]
            ).map((feature) => (
              <li key={feature}>
                <BloomIcon name="check" />
                {feature}
              </li>
            ))}
          </ul>
        </div>
      )}
      {item.note && <p className="bc-package-note">{item.note}</p>}
      {item.extra && (
        <p className="bc-package-note">
          <BloomIcon name="camera" />
          {item.extra}
        </p>
      )}
      <button
        type="button"
        className={
          "bc-button " +
          (item.id === "individual"
            ? "bc-button-primary"
            : "bc-button-secondary")
        }
        onClick={() => onChoose(item.id)}
      >
        Enquire about {item.name.toLowerCase()} <BloomIcon name="arrow" />
      </button>
    </article>
  );
}

export default function BloomPhotography() {
  const [packageGroup, setPackageGroup] = useState("graduation");
  const [selectedPackageId, setSelectedPackageId] = useState("individual");
  const [videoAddOn, setVideoAddOn] = useState(false);
  const [options, setOptions] = useState([]);
  const [people, setPeople] = useState(1);
  const [date, setDate] = useState("");
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");
  const root = useRef(null);
  const sectionNavigation = useRef(null);
  const activeSection = useActiveSection(SECTION_IDS, sectionNavigation);
  const packageSelect = useRef(null);
  const selectedPackage = allBloomPackages.find(
    (item) => item.id === selectedPackageId,
  );
  const isGraduation = graduationPackages.some(
    (item) => item.id === selectedPackageId,
  );
  const groupSize = Math.max(1, Number(people) || 1);
  const total =
    selectedPackage.price * (selectedPackageId === "group" ? groupSize : 1) +
    (isGraduation && videoAddOn ? 15000 : 0);
  const group = packageGroups.find((item) => item.id === packageGroup);
  const displayedPackages =
    packageGroup === "graduation"
      ? graduationPackages
      : customPackages.filter((item) =>
          packageGroup === "video"
            ? item.id === "videography"
            : item.id !== "videography",
        );
  const cover = bloomPhotoCategories[0].albums[0].images[0];
  const graduation = bloomPhotoCategories[1].albums[1].images[0];

  useEffect(() => {
    const nodes = root.current.querySelectorAll("[data-bc-reveal]");
    if (
      !window.IntersectionObserver ||
      window.matchMedia("(prefers-reduced-motion: reduce), (max-width: 1023px)").matches
    )
      return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) {
            entry.target.animate(
              [
                { opacity: 0, transform: "translateY(22px)" },
                { opacity: 1, transform: "translateY(0)" },
              ],
              { duration: 650, easing: "cubic-bezier(.2,.7,.2,1)" },
            );
            observer.unobserve(entry.target);
          }
      },
      { threshold: 0.08 },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  const scrollTo = (id) =>
    document
      .getElementById(id)
      ?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
        block: "start",
      });
  const choosePackage = (id) => {
    setSelectedPackageId(id);
    setOptions([]);
    setVideoAddOn(false);
    scrollTo("bloom-enquiry");
    packageSelect.current?.focus({ preventScroll: true });
  };
  const selectService = (service) => {
    setPackageGroup(service.group);
    setSelectedPackageId(service.packageId);
    setOptions([]);
    setVideoAddOn(false);
    scrollTo("bloom-packages");
  };
  const message = [
    "Hi Bloom Capture! I'd like to enquire about the " +
      selectedPackage.name +
      (isGraduation ? " graduation" : "") +
      " package.",
    isGraduation
      ? "Listed package total: " +
        formatBloomPrice(total) +
        (selectedPackageId === "group" ? " for " + groupSize + " people" : "") +
        (videoAddOn ? " (includes graduation videography add-on)" : "")
      : "Guide budget: " +
        formatBloomPrice(selectedPackage.price) +
        ". Please confirm a quote for my selected services.",
    date && "Preferred date: " + date,
    location.trim() && "Location: " + location.trim(),
    isGraduation &&
      videoAddOn &&
      "Video: up to 1-minute edited graduation video, including shooting and editing.",
    !isGraduation &&
      options.length > 0 &&
      "Requested services: " + options.join(", "),
    notes.trim() && "Details: " + notes.trim(),
    "Please confirm availability, inclusions, and the final price.",
  ]
    .filter(Boolean)
    .join("\n");
  const whatsapp =
    "https://wa.me/94763307535?text=" + encodeURIComponent(message);

  return (
    <main className="bc-page" ref={root}>
      <section className="bc-hero bc-section" aria-labelledby="bc-title">
        <div className="bc-hero-copy">
          <a className="bc-back" href="/#service-page">
            NuraNova <span>/</span> Photography & film
          </a>
          <BloomBrand />
          <span className="bc-eyebrow">
            <span className="bc-status-dot" />
            Made for the moments that matter
          </span>
          <h1 id="bc-title">
            Where moments
            <br />
            <span>
              bloom into
              <br />
              memories.
            </span>
          </h1>
          <p>
            From your graduation to your wedding day. Photography, film, and the
            finishing touches, all with Bloom Capture.
          </p>
          <div className="bc-hero-actions">
            <a className="bc-button bc-button-primary" href="#bloom-packages">
              Explore packages <BloomIcon name="arrow" />
            </a>
            <a className="bc-text-link" href="#bloom-gallery">
              See our work <span aria-hidden="true">↗</span>
            </a>
          </div>
          <div className="bc-hero-footnote">
            <span>
              <BloomIcon name="camera" />
              Photography
            </span>
            <span>
              <BloomIcon name="video" />
              Videography
            </span>
            <span>
              <BloomIcon name="spark" />
              Finishing
            </span>
          </div>
        </div>
        <div
          className="bc-hero-art"
          aria-label="Portrait and graduation photography by Bloom Capture"
        >
          <div className="bc-orbit bc-orbit-one" aria-hidden="true" />
          <div className="bc-orbit bc-orbit-two" aria-hidden="true" />
          <figure className="bc-hero-photo bc-hero-photo-main">
            <ResponsiveImage
              src={cover.src}
              sizes="(max-width: 1023px) 65vw, 480px"
              loading="eager"
              alt={cover.alt}
              width={cover.width}
              height={cover.height}
              fetchPriority="high"
            />
            <figcaption>
              <span>Bloom Capture stories</span>
              <span>01 / Portraits</span>
            </figcaption>
          </figure>
          <figure className="bc-hero-photo bc-hero-photo-side">
            <ResponsiveImage
              src={graduation.src}
              sizes="(max-width: 1023px) 45vw, 280px"
              alt={graduation.alt}
              width={graduation.width}
              height={graduation.height}
            />
            <figcaption>Milestones, remembered.</figcaption>
          </figure>
          <div className="bc-art-label">
            <span className="bc-icon-tile">
              <BloomIcon name="camera" />
            </span>
            <div>
              <strong>Your story, in focus.</strong>
              <span>From the first frame to the final print</span>
            </div>
          </div>
          <span className="bc-art-star" aria-hidden="true">
            ✳
          </span>
        </div>
      </section>

      <nav className="bc-jumpnav" aria-label="Explore Bloom Capture" ref={sectionNavigation}>
        <a href="#bloom-services" aria-current={activeSection === "bloom-services" ? "location" : undefined}>
          <span className="section-nav-label-desktop">Our services</span>
          <span className="section-nav-label-mobile">Services</span>
        </a>
        <a href="#bloom-packages" aria-current={activeSection === "bloom-packages" ? "location" : undefined}>
          <span className="section-nav-label-desktop">Packages &amp; prices</span>
          <span className="section-nav-label-mobile">Packages</span>
        </a>
        <a href="#bloom-gallery" aria-current={activeSection === "bloom-gallery" ? "location" : undefined}>
          <span className="section-nav-label-desktop">Photo collections</span>
          <span className="section-nav-label-mobile">Gallery</span>
        </a>
        <a href="#bloom-enquiry" aria-current={activeSection === "bloom-enquiry" ? "location" : undefined}>
          <span className="section-nav-label-desktop">Plan your shoot</span>
          <span className="section-nav-label-mobile">Enquire</span>
          <BloomIcon name="arrow" />
        </a>
      </nav>

      <section
        className="bc-section bc-services"
        id="bloom-services"
        aria-labelledby="bc-services-title"
      >
        <header className="bc-section-heading" data-bc-reveal>
          <div>
            <span className="bc-eyebrow">One place. Every chapter.</span>
            <h2 id="bc-services-title">
              What are we
              <br />
              <span>celebrating?</span>
            </h2>
          </div>
          <p>
            Find the right coverage for your occasion, then bring it to life
            with photography, video, albums, prints, and framing.
          </p>
        </header>
        <div className="bc-services-grid" data-bc-reveal>
          {photographyServices.map((service, index) => (
            <button
              className={"bc-service-tile bc-service-" + service.id}
              key={service.id}
              type="button"
              onClick={() => selectService(service)}
            >
              <span className="bc-icon-tile">
                <BloomIcon name={service.icon} />
              </span>
              <span className="bc-service-number">0{index + 1}</span>
              <h3>{service.name}</h3>
              <p>{service.text}</p>
              <span className="bc-service-action">
                View packages <BloomIcon name="arrow" />
              </span>
            </button>
          ))}
        </div>
      </section>

      <section
        className="bc-section bc-packages"
        id="bloom-packages"
        aria-labelledby="bc-packages-title"
      >
        <header className="bc-section-heading" data-bc-reveal>
          <div>
            <span className="bc-eyebrow">Your moment. Your package.</span>
            <h2 id="bc-packages-title">
              Beautiful memories.
              <br />
              <span>Thoughtful packages.</span>
            </h2>
          </div>
          <p>
            Compare the details, choose your coverage, and tell us what you have
            in mind. All prices are in Sri Lankan rupees.
          </p>
        </header>
        <div
          className="bc-segment bc-package-segment"
          role="group"
          aria-label="Package categories"
        >
          {packageGroups.map((item) => (
            <button
              type="button"
              key={item.id}
              aria-pressed={packageGroup === item.id}
              onClick={() => setPackageGroup(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <p className="bc-package-context" aria-live="polite">
          {group.description}
        </p>
        <div
          className={"bc-packages-grid bc-packages-" + packageGroup}
          key={packageGroup}
        >
          {displayedPackages.map((item) => (
            <PackageCard
              key={item.id}
              item={item}
              graduation={packageGroup === "graduation"}
              onChoose={choosePackage}
            />
          ))}
          {packageGroup === "video" && (
            <aside className="bc-video-note">
              <span className="bc-icon-tile">
                <BloomIcon name="video" />
              </span>
              <h3>
                From shooting
                <br />
                to the final cut.
              </h3>
              <p>
                Bring your video shooting, editing, and colour grading together.
                Tell us the occasion, length, and style so we can confirm a
                tailored quote.
              </p>
              <span>
                For graduation, explore our separate Rs. 15,000 video add-on
                below.
              </span>
            </aside>
          )}
        </div>
        {packageGroup === "graduation" && (
          <aside className="bc-video-addon">
            <span className="bc-icon-tile">
              <BloomIcon name="video" />
            </span>
            <div>
              <span className="bc-eyebrow">Make the memory move</span>
              <h3>Graduation videography add-on</h3>
              <p>
                Up to a 1-minute professionally edited video. Shooting and
                editing included. Add it to any graduation photography package.
              </p>
            </div>
            <div className="bc-addon-price">
              <strong>{formatBloomPrice(15000)}</strong>
              <button
                type="button"
                className="bc-text-link"
                onClick={() => {
                  setSelectedPackageId("individual");
                  setOptions([]);
                  setVideoAddOn(true);
                  scrollTo("bloom-enquiry");
                  packageSelect.current?.focus({ preventScroll: true });
                }}
              >
                Plan photos + video <BloomIcon name="arrow" />
              </button>
            </div>
          </aside>
        )}
        {packageGroup !== "graduation" && (
          <p className="bc-budget-note">
            <BloomIcon name="plus" />
            Custom package prices change with your selected services. Album
            design, printing, framing, and camera coverage are confirmed in your
            quote.
          </p>
        )}
      </section>

      <section
        className="bc-section bc-finishing"
        aria-labelledby="bc-finishing-title"
        data-bc-reveal
      >
        <BloomFinishingSlideshow>
          <BloomIcon name="spark" />
          Beyond the photograph
        </BloomFinishingSlideshow>
        <div className="bc-finishing-copy">
          <span className="bc-eyebrow">All the finishing touches</span>
          <h2 id="bc-finishing-title">
            From a beautiful frame
            <br />
            <span>to a place on your wall.</span>
          </h2>
          <p>
            Keep everything together with Bloom Capture. Choose the finishing
            services you need and we’ll include them in your custom quote.
          </p>
          <div className="bc-finishing-tags">
            {finishingOptions.map((option) => (
              <span key={option}>
                <BloomIcon name="check" />
                {option}
              </span>
            ))}
          </div>
          <a className="bc-text-link" href="#bloom-enquiry">
            Build your enquiry <BloomIcon name="arrow" />
          </a>
        </div>
      </section>

      <BloomGallery />

      <section
        className="bc-section bc-process"
        aria-labelledby="bc-process-title"
        data-bc-reveal
      >
        <header>
          <span className="bc-eyebrow">Easy from the first hello</span>
          <h2 id="bc-process-title">
            You live the moment.
            <br />
            <span>We’ll help you keep it.</span>
          </h2>
        </header>
        <ol>
          {[
            [
              "Tell us your story",
              "Choose your occasion, date, and the services you need.",
            ],
            [
              "Shape the details",
              "We confirm availability, coverage, and your final quote together.",
            ],
            [
              "Make the memories",
              "Enjoy your session, then bring the results to life with your chosen finishes.",
            ],
          ].map(([title, text], index) => (
            <li key={title}>
              <span>0{index + 1}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section
        className="bc-section bc-enquiry"
        id="bloom-enquiry"
        aria-labelledby="bc-enquiry-title"
      >
        <div className="bc-enquiry-copy" data-bc-reveal>
          <BloomBrand />
          <span className="bc-eyebrow">Let’s make it yours</span>
          <h2 id="bc-enquiry-title">
            A little planning.
            <br />
            <span>A lifetime of memories.</span>
          </h2>
          <p>
            Choose a package and share a few details. Your enquiry opens in
            WhatsApp, ready to send to Bloom Capture.
          </p>
          <a className="bc-phone" href="tel:+94763307535">
            +94 76 330 7535 <BloomIcon name="arrow" />
          </a>
          <p className="bc-enquiry-small">
            Your date and final price are confirmed with our team. Sending an
            enquiry doesn’t reserve a booking.
          </p>
          <div className="bc-slogan-logo">
            <div>
              <ResponsiveImage
                src="/services/bloom-capture/logo-with-slogan.png"
                alt="Bloom Capture — Where moments bloom into memories"
                width="9895"
                height="5581"
                loading="lazy"
              />
            </div>
          </div>
        </div>
        <form
          className="bc-enquiry-form"
          onSubmit={(event) => {
            event.preventDefault();
            window.open(whatsapp, "_blank", "noopener,noreferrer");
          }}
        >
          <div className="bc-form-heading">
            <span className="bc-icon-tile">
              <BloomIcon name="camera" />
            </span>
            <div>
              <h3>Plan your moment</h3>
              <p>One enquiry, everything you need.</p>
            </div>
          </div>
          <label>
            Choose your package
            <select
              ref={packageSelect}
              value={selectedPackageId}
              onChange={(event) => {
                setSelectedPackageId(event.target.value);
                setVideoAddOn(false);
                setOptions([]);
              }}
            >
              <optgroup label="Graduation packages">
                {graduationPackages.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} — {formatBloomPrice(item.price)}
                    {item.id === "group" ? " per person" : ""}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Custom coverage · guide budgets">
                {customPackages.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} — {formatBloomPrice(item.price)}
                  </option>
                ))}
              </optgroup>
            </select>
          </label>
          {selectedPackageId === "group" && (
            <label>
              Number of people
              <input
                type="number"
                min="1"
                max="999"
                step="1"
                required
                value={people}
                onChange={(event) => setPeople(event.target.value)}
              />
            </label>
          )}
          {isGraduation ? (
            <label className="bc-checkbox bc-add-video">
              <input
                type="checkbox"
                checked={videoAddOn}
                onChange={(event) => setVideoAddOn(event.target.checked)}
              />
              <span>
                <strong>
                  Add graduation video <b>+ Rs. 15,000</b>
                </strong>
                <small>Up to 1 minute, professionally shot and edited.</small>
              </span>
            </label>
          ) : (
            <fieldset className="bc-options">
              <legend>
                {selectedPackageId === "videography"
                  ? "Services you need"
                  : "Finishing & coverage requests"}
              </legend>
              {(selectedPackageId === "videography"
                ? ["Video shooting", "Editing", "Colour grading"]
                : [
                    ...finishingOptions,
                    "Videography",
                    ...(selectedPackageId === "events"
                      ? ["Up to 5 cameras"]
                      : []),
                  ]
              ).map((option) => (
                <label className="bc-checkbox" key={option}>
                  <input
                    type="checkbox"
                    checked={options.includes(option)}
                    onChange={() =>
                      setOptions((value) =>
                        value.includes(option)
                          ? value.filter((item) => item !== option)
                          : [...value, option],
                      )
                    }
                  />
                  <span>{option}</span>
                </label>
              ))}
            </fieldset>
          )}
          <div className="bc-form-row">
            <label>
              Preferred date <small>(optional)</small>
              <input
                type="date"
                min={new Date().toLocaleDateString("en-CA")}
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
            </label>
            <label>
              Location <small>(optional)</small>
              <input
                type="text"
                value={location}
                maxLength={160}
                onChange={(event) => setLocation(event.target.value)}
                placeholder="City or venue"
                autoComplete="address-level2"
              />
            </label>
          </div>
          <label>
            Anything else? <small>(optional)</small>
            <textarea
              value={notes}
              maxLength={1200}
              rows={3}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Your occasion, style, timing, or special requests…"
            />
          </label>
          <div className="bc-enquiry-total" aria-live="polite">
            <div>
              <span>
                {isGraduation ? "Listed package total" : "Guide budget"}
              </span>
              <strong>{formatBloomPrice(total)}</strong>
            </div>
            <small>
              {isGraduation
                ? "Availability and any additional services confirmed by our team."
                : "A tailored quote will confirm the final price for your selected services."}
            </small>
          </div>
          <button type="submit" className="bc-button bc-button-primary">
            Continue on WhatsApp <BloomIcon name="arrow" />
          </button>
          <p className="bc-form-footnote">
            Opens WhatsApp with your selected details. You send the message.
          </p>
        </form>
      </section>

      <section className="bc-section bc-faq" aria-labelledby="bc-faq-title">
        <div>
          <span className="bc-eyebrow">A few helpful details</span>
          <h2 id="bc-faq-title">
            Before the
            <br />
            <span>first frame.</span>
          </h2>
        </div>
        <div className="bc-faq-list">
          {[
            [
              "What’s included in the graduation packages?",
              "Group coverage is Rs. 3,750 per person with up to 15 edited photos each. Individual coverage is Rs. 8,750 with up to 30 edited photos, a 1-hour session, and unlimited unedited JPGs. Couple coverage is Rs. 14,750 with up to 30 edited photos per person, a 2-hour session, and unlimited unedited JPGs.",
            ],
            [
              "Can I add video to a graduation package?",
              "Yes. Add Rs. 15,000 to any graduation photography package for an up to 1-minute professionally edited video, including shooting and editing. This is separate from our custom videography service.",
            ],
            [
              "Are albums, printing, and framing included?",
              "These are available services for custom coverage. Choose what you need in your enquiry; the final inclusions and price will be confirmed in your quote.",
            ],
            [
              "How do custom package prices work?",
              "Preshoots, weddings, events, birthdays, and videography use guide budgets. Your selected services affect the final quote. Tell us the occasion and what you need so we can confirm coverage and pricing.",
            ],
            [
              "How do I confirm a date or delivery details?",
              "Send your preferred date, location, and package through WhatsApp. We’ll discuss availability, delivery details, and the final quote with you before confirming your booking.",
            ],
          ].map(([question, answer]) => (
            <details key={question}>
              <summary>
                {question}
                <BloomIcon name="plus" />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Temporary development shortcut to open the private /payment page in a separate tab */}
      <div className="bc-section bc-dev-payment-bar">
        <a
          className="bc-button bc-button-primary bc-dev-payment-btn"
          href="/payment"
          target="_blank"
          rel="noopener noreferrer"
        >
          Payment <BloomIcon name="arrow" />
        </a>
      </div>
    </main>
  );
}
