import { PRESET_PLACEHOLDER } from "@/constants/transform";

interface FromMatch {
  /** The path segment in the `:preset` position, when `from` has one. */
  preset?: string;
  /** Everything after `from`: the file's path, query and hash. */
  rest: string;
}

const withoutTrailingSlash = (base: string): string => base.replace(/\/+$/, "");

// The rest must start a new path segment (or the query/hash), so
// `images.example.com` never matches `images.example.com.evil.net`.
const isBoundary = (rest: string): boolean => rest === "" || /^[/?#]/.test(rest);

/**
 * Whether `url` starts with `from`, and what's left after it. `from` may
 * hold one `:preset` segment, e.g. `https://images.example.com/i/:preset`,
 * which matches any single path segment and reports it as the preset.
 * Null when the URL doesn't match.
 */
const matchFrom = (url: string, from: string): FromMatch | null => {
  const placeholderIndex = from.indexOf(PRESET_PLACEHOLDER);

  if (placeholderIndex === -1) {
    const base = withoutTrailingSlash(from);
    const rest = url.slice(base.length);
    return url.startsWith(base) && isBoundary(rest) ? { rest } : null;
  }

  const before = from.slice(0, placeholderIndex);
  const after = withoutTrailingSlash(from.slice(placeholderIndex + PRESET_PLACEHOLDER.length));
  if (!url.startsWith(before)) return null;

  const [preset = ""] = url.slice(before.length).split(/[/?#]/, 1);
  const afterPreset = url.slice(before.length + preset.length);
  if (!preset || !afterPreset.startsWith(after)) return null;

  // A preset needs a file after it: `/i/lightbox` alone isn't an image.
  const rest = afterPreset.slice(after.length);
  return rest.startsWith("/") && rest.length > 1 ? { preset, rest } : null;
};

export type { FromMatch };
export default matchFrom;
