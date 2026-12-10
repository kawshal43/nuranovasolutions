import { getImage } from "./images";

export const VIDEO_MOTION_HERO_ID = "JbI-GE_wRIw";

// The tall hero card crops widescreen images, so allow for the covered width.
export const WHEEL_POSTER_SIZES = "(max-width: 340px) 350px, (max-width: 515px) 105vw, (max-width: 640px) 540px, (max-width: 850px) 53vw, 712px";
export const GALLERY_POSTER_SIZES = "(max-width: 640px) 43vw, (max-width: 900px) 28vw, (max-width: 1392px) 21vw, 285px";

export function getVideoMotionPoster(id) {
  const image = getImage(`/src-assets/video-posters/${id}.jpg`);
  if (!image) return null;

  return {
    src: image.variants.at(-1).src,
    srcSet: image.variants.map(({ src, width }) => `${src} ${width}w`).join(", "),
    width: image.width,
    height: image.height,
  };
}
