import { useState } from "react";
import { getYouTubeThumbnail } from "../data/videoMotionPortfolio";
import { GALLERY_POSTER_SIZES, getVideoMotionPoster } from "../lib/videoMotionPosters";

export function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8.2 5.8v12.4L18 12 8.2 5.8Z" fill="currentColor" />
    </svg>
  );
}

export function ChevronIcon({ direction = "right" }) {
  return (
    <svg className={direction === "left" ? "is-left" : undefined} viewBox="0 0 24 24" aria-hidden="true">
      <path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

export function VideoThumbnail({ project, eager = false, priority = false, sizes = GALLERY_POSTER_SIZES }) {
  const [source, setSource] = useState("local");
  const poster = source === "local" ? getVideoMotionPoster(project.id) : null;

  if (source === "unavailable") return null;

  return (
    <img
      src={poster?.src ?? getYouTubeThumbnail(project, source === "youtube-hq")}
      srcSet={poster?.srcSet}
      sizes={poster ? sizes : undefined}
      alt=""
      width={poster?.width ?? 1280}
      height={poster?.height ?? 720}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      draggable={false}
      onError={() => {
        if (poster) setSource("youtube");
        else if (source === "youtube-hq" || project.thumbnailQuality === "hq") setSource("unavailable");
        else setSource("youtube-hq");
      }}
    />
  );
}
