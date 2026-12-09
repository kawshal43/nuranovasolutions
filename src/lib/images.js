import manifest from "../data/imageManifest.json";

export const getImage = (src) => manifest[src];
export const imageSource = (src) => manifest[src]?.variants.at(-1).src ?? src;
