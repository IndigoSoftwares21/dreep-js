import { WEBHOOK_SIGNATURE_PART } from "@/constants/webhooks";

interface ParseWebhookSignatureHeaderParams {
  header: string;
}

interface ParsedWebhookSignatureHeader {
  /** NaN when the header has no usable `t`. */
  timestamp: number;
  /** Undefined when the header has no `v1`. */
  signature: string | undefined;
}

/**
 * Splits `t=<unix seconds>,v1=<hex>` the way the API's reference verifier
 * does: parts are trimmed, a value may itself contain `=`, and when a key
 * repeats the last one wins.
 */
const parseWebhookSignatureHeader = ({
  header,
}: ParseWebhookSignatureHeaderParams): ParsedWebhookSignatureHeader => {
  const parts = new Map<string, string>();

  for (const part of header.split(WEBHOOK_SIGNATURE_PART.SEPARATOR)) {
    const [key = "", ...rest] = part
      .trim()
      .split(WEBHOOK_SIGNATURE_PART.KEY_VALUE_SEPARATOR);
    parts.set(key, rest.join(WEBHOOK_SIGNATURE_PART.KEY_VALUE_SEPARATOR));
  }

  const timestamp = parts.get(WEBHOOK_SIGNATURE_PART.TIMESTAMP);

  return {
    timestamp: timestamp === undefined ? Number.NaN : Number(timestamp),
    signature: parts.get(WEBHOOK_SIGNATURE_PART.VERSION) || undefined,
  };
};

export default parseWebhookSignatureHeader;
