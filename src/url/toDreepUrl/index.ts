import { CLOUDFLARE_IMAGE_SEGMENT, DREEP_IMAGE_SEGMENT } from "@/constants/transform";

interface ToDreepUrlOptions {
  /** Where the image is served today, e.g. `https://images.example.com`. */
  from: string;
  /** Where Dreep serves it, e.g. `https://cdn.dreep.cloud/your-project`. */
  to: string;
}

const withoutTrailingSlash = (base: string): string => base.replace(/\/+$/, "");

/**
 * Moves an image URL from R2 or Cloudflare Images to Dreep: swaps the base
 * and turns `/cdn-cgi/image/` into `/_img/`. The file's path and the
 * transform options stay as they are. A URL that doesn't start with `from`
 * comes back unchanged, so it's safe to run over every URL you store.
 *
 * Pure string work, no API key, so it fits a one-off migration script.
 *
 * @example
 * toDreepUrl(
 *   "https://images.example.com/cdn-cgi/image/width=400/products/1.jpg",
 *   { from: "https://images.example.com", to: "https://cdn.dreep.cloud/acme-a1b2c3" },
 * )
 * // https://cdn.dreep.cloud/acme-a1b2c3/_img/width=400/products/1.jpg
 */
const toDreepUrl = (url: string, { from, to }: ToDreepUrlOptions): string => {
  const fromBase = withoutTrailingSlash(from);
  const rest = url.slice(fromBase.length);

  const isUnderFrom = url.startsWith(fromBase) && (rest === "" || /^[/?#]/.test(rest));
  if (!isUnderFrom) {
    return url;
  }

  const path = rest.startsWith(CLOUDFLARE_IMAGE_SEGMENT)
    ? `${DREEP_IMAGE_SEGMENT}${rest.slice(CLOUDFLARE_IMAGE_SEGMENT.length)}`
    : rest;

  return `${withoutTrailingSlash(to)}${path}`;
};

export type { ToDreepUrlOptions };
export default toDreepUrl;
