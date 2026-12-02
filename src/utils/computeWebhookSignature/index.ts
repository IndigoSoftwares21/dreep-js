import { createHmac } from "node:crypto";
import { WEBHOOK_SIGNED_CONTENT_SEPARATOR } from "@/constants/webhooks";

interface ComputeWebhookSignatureParams {
  timestamp: number;
  payload: string | Uint8Array;
  secret: string;
}

/**
 * HMAC-SHA256 in hex over `<timestamp>.<raw body>`, keyed with the full
 * endpoint secret (`whsec_` included), matching the API's
 * buildWebhookSignature. A Buffer is hashed as the bytes received, so nothing
 * is lost to decoding.
 */
const computeWebhookSignature = ({
  timestamp,
  payload,
  secret,
}: ComputeWebhookSignatureParams): string =>
  createHmac("sha256", secret)
    .update(`${timestamp}${WEBHOOK_SIGNED_CONTENT_SEPARATOR}`)
    .update(payload)
    .digest("hex");

export default computeWebhookSignature;
