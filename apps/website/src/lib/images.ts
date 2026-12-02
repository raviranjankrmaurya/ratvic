import { assets, type AssetKey } from "@/content/assets.generated";

export type ImageRef = { src: string; srcSet?: string; alt: string; width: number; height: number; blurDataUrl: string };

/** Build a responsive image reference from the generated asset manifest. */
export function img(key: AssetKey, width: 800 | 1600 = 1600, altOverride?: string): ImageRef {
  const asset = assets[key];
  return {
    src: `/assets/images/${key}-${width}.webp`,
    srcSet: `/assets/images/${key}-800.webp 800w, /assets/images/${key}-1600.webp 1600w`,
    alt: altOverride ?? asset.alt,
    width: asset.width,
    height: asset.height,
    blurDataUrl: asset.blur,
  };
}

export const assetList = Object.entries(assets).map(([key, value]) => ({ key: key as AssetKey, ...value }));
