import { getImage } from "../lib/images";

export default function ResponsiveImage({ src, sizes = "100vw", loading = "lazy", decoding = "async", width, height, ...props }) {
  const image = getImage(src);
  return (
    <img
      {...props}
      src={image ? image.variants.at(-1).src : src}
      srcSet={image?.variants.map((variant) => `${variant.src} ${variant.width}w`).join(", ")}
      sizes={image ? sizes : undefined}
      width={width ?? image?.width}
      height={height ?? image?.height}
      loading={loading}
      decoding={decoding}
    />
  );
}
