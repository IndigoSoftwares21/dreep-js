import { CLOUDFLARE_IMAGE_SEGMENT, DREEP_IMAGE_SEGMENT } from "@/constants/transform";
import buildAssetUrl from "@/url/buildAssetUrl";
import type { TransformParams } from "@/types/transform";
import matchFrom from "@/url/toDreepUrl/matchFrom";

interface ToDreepUrlOptions {
  /**
   * Where the image is served today, e.g. `https://images.example.com`.
   * Mark a preset in the path with `:preset`: `https://images.example.com/i/:preset`.
   */
  from: string;
  /** Where Dreep serves it, e.g. `https://cdn.dreep.cloud/your-project`. */
  to: string;
  /**
   * Settings for presets found in the path. A preset not listed here becomes
   * `?p=<name>`, so it needs a Dreep preset with the same name.
   */
  presets?: Record<string, TransformParams>;
  /** Options for every converted URL. A preset's settings win where both set one. */
  transform?: TransformParams;
}

const withoutTrailingSlash = (base: string): string => base.replace(/\/+$/, "");

/**
 * Moves an image URL from R2, Cloudflare Images or your own image worker to
 * Dreep. It swaps the base, turns `/cdn-cgi/image/` into `/_img/`, and turns
 * a preset in the path into Dreep options. The file's path stays the same.
 * A URL that doesn't match `from` comes back unchanged, so it's safe to run
 * over every URL you store.
 *
 * Pure string work, no API key, so it fits a one-off migration script.
 *
 * @example
 * toDreepUrl("https://r2.example.com/i/lightbox/events/1.jpg", {
 *   from: "https://r2.example.com/i/:preset",
 *   to: "https://images.example.com",
 *   presets: { lightbox: { width: 1600, format: "webp" } },
 * })
 * // https://images.example.com/events/1.jpg?format=webp&width=1600
 */
const toDreepUrl = (url: string, { from, to, presets, transform }: ToDreepUrlOptions): string => {
  const match = matchFrom(url, from);
  if (!match) {
    return url;
  }

  const path = match.rest.startsWith(CLOUDFLARE_IMAGE_SEGMENT)
    ? `${DREEP_IMAGE_SEGMENT}${match.rest.slice(CLOUDFLARE_IMAGE_SEGMENT.length)}`
    : match.rest;
  const converted = `${withoutTrailingSlash(to)}${path}`;

  const presetTransform = match.preset ? (presets?.[match.preset] ?? { preset: match.preset }) : undefined;
  if (!presetTransform && !transform) {
    return converted;
  }

  return buildAssetUrl({ target: converted, transform: { ...transform, ...presetTransform } });
};

export type { ToDreepUrlOptions };
export default toDreepUrl;
