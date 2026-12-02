import { BUCKET_SIGNATURE_SCOPE, QUERY_PARAM } from "@/constants/api";
import { ERROR_MESSAGE } from "@/constants/errors";
import DreepError from "@/errors/DreepError";
import canonicalizeTransformParams from "@/utils/canonicalizeTransformParams";
import computeSignature from "@/utils/computeSignature";
import toTransformQuery from "@/utils/toTransformQuery";
import type { BucketTarget } from "@/types/urlTarget";
import type { TransformParams } from "@/types/transform";

interface BuildSignedBucketUrlParams {
  target: BucketTarget;
  signingSecret: string | undefined;
  /** Seconds from now until the link stops working. */
  expiresIn: number;
  transform?: TransformParams | undefined;
}

const SECONDS_PER_MILLISECOND = 1000;

/**
 * Builds a time-limited URL for a file in a connected bucket whose access is
 * set to "Signed links".
 *
 * The payload is four lines — `bucket-path`, the key, `expires`, and the
 * canonical transform JSON (empty for the original) — so the signature covers
 * exactly which file, size and format the link may fetch.
 *
 * @example
 * buildSignedBucketUrl({
 *   target: { baseUrl: "https://images.acme.com", key: "products/1.heic" },
 *   signingSecret,
 *   expiresIn: 3600,
 *   transform: { width: 800, format: "webp" },
 * })
 * // https://images.acme.com/products/1.heic?exp=…&format=webp&sig=…&width=800
 */
const buildSignedBucketUrl = ({
  target,
  signingSecret,
  expiresIn,
  transform,
}: BuildSignedBucketUrlParams): string => {
  if (!signingSecret) {
    throw new DreepError(ERROR_MESSAGE.MISSING_SIGNING_SECRET);
  }

  const key = target.key.replace(/^\/+/, "");
  if (!key) {
    throw new DreepError(ERROR_MESSAGE.MISSING_BUCKET_KEY);
  }

  const expires = Math.floor(Date.now() / SECONDS_PER_MILLISECOND) + expiresIn;

  const canonical = canonicalizeTransformParams({ transform: transform ?? {} });
  const preset = transform?.preset;
  const hasParams =
    Object.values(canonical).some((value) => value !== undefined) ||
    preset !== undefined;
  const paramsString = hasParams
    ? JSON.stringify({ ...canonical, [QUERY_PARAM.PRESET]: preset })
    : "";

  const payload = [BUCKET_SIGNATURE_SCOPE, key, String(expires), paramsString].join("\n");

  // Each segment is encoded on its own so the API decodes back the exact key
  // that was signed.
  const path = key.split("/").map(encodeURIComponent).join("/");
  const url = new URL(`${target.baseUrl.replace(/\/+$/, "")}/${path}`);

  for (const [name, value] of Object.entries(toTransformQuery({ transform }))) {
    if (value !== undefined) {
      url.searchParams.set(name, String(value));
    }
  }
  url.searchParams.set(QUERY_PARAM.EXPIRES, String(expires));
  url.searchParams.set(
    QUERY_PARAM.SIGNATURE,
    computeSignature({ payload, secret: signingSecret }),
  );
  url.searchParams.sort();

  return url.toString();
};

export default buildSignedBucketUrl;
