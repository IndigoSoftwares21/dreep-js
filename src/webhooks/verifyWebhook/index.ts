import { ERROR_MESSAGE, WEBHOOK_ERROR_CODE } from "@/constants/errors";
import { WEBHOOK_DEFAULT_TOLERANCE_SECONDS } from "@/constants/webhooks";
import DreepError from "@/errors/DreepError";
import DreepWebhookSignatureError from "@/errors/DreepWebhookSignatureError";
import computeWebhookSignature from "@/utils/computeWebhookSignature";
import isSignatureEqual from "@/utils/isSignatureEqual";
import parseWebhookSignatureHeader from "@/utils/parseWebhookSignatureHeader";
import type { DreepWebhookEvent } from "@/types/webhook";

export interface VerifyWebhookParams {
  /** The raw request body, exactly as received. Not parsed JSON. */
  payload: string | Uint8Array;
  /** The `Dreep-Signature` header. */
  header: string | null | undefined;
  /** The endpoint's signing secret, `whsec_…`. */
  secret: string;
  /** Max distance between the signature's timestamp and now. Defaults to 300. */
  toleranceSeconds?: number;
}

const SECONDS_PER_MILLISECOND = 1000;

/**
 * Checks a webhook delivery's Dreep-Signature against its raw body and returns
 * the parsed event. Throws DreepWebhookSignatureError when the header is
 * missing or malformed, the timestamp is more than `toleranceSeconds` from now
 * (either way), or the signature doesn't match.
 *
 * @example
 * const event = verifyWebhook({ payload: req.body, header: req.get("Dreep-Signature"), secret });
 */
const verifyWebhook = ({
  payload,
  header,
  secret,
  toleranceSeconds = WEBHOOK_DEFAULT_TOLERANCE_SECONDS,
}: VerifyWebhookParams): DreepWebhookEvent => {
  if (!secret) {
    throw new DreepError(ERROR_MESSAGE.MISSING_WEBHOOK_SECRET);
  }

  if (typeof payload !== "string" && !(payload instanceof Uint8Array)) {
    throw new DreepError(ERROR_MESSAGE.WEBHOOK_PAYLOAD_NOT_RAW);
  }

  if (!header) {
    throw new DreepWebhookSignatureError(ERROR_MESSAGE.WEBHOOK_MISSING_SIGNATURE, {
      code: WEBHOOK_ERROR_CODE.MISSING_SIGNATURE,
    });
  }

  const { timestamp, signature } = parseWebhookSignatureHeader({ header });

  if (!Number.isInteger(timestamp) || !signature) {
    throw new DreepWebhookSignatureError(ERROR_MESSAGE.WEBHOOK_MALFORMED_SIGNATURE, {
      code: WEBHOOK_ERROR_CODE.MALFORMED_SIGNATURE,
    });
  }

  const now = Math.floor(Date.now() / SECONDS_PER_MILLISECOND);

  if (Math.abs(now - timestamp) > toleranceSeconds) {
    throw new DreepWebhookSignatureError(ERROR_MESSAGE.WEBHOOK_TIMESTAMP_OUT_OF_TOLERANCE, {
      code: WEBHOOK_ERROR_CODE.TIMESTAMP_OUT_OF_TOLERANCE,
    });
  }

  const expected = computeWebhookSignature({ timestamp, payload, secret });

  if (!isSignatureEqual({ expected, received: signature })) {
    throw new DreepWebhookSignatureError(ERROR_MESSAGE.WEBHOOK_SIGNATURE_MISMATCH, {
      code: WEBHOOK_ERROR_CODE.SIGNATURE_MISMATCH,
    });
  }

  const body = typeof payload === "string" ? payload : new TextDecoder().decode(payload);

  try {
    return JSON.parse(body);
  } catch (error) {
    throw new DreepError(ERROR_MESSAGE.WEBHOOK_PAYLOAD_NOT_JSON, { cause: error });
  }
};

export default verifyWebhook;
