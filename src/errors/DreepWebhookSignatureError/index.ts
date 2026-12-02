import DreepError from "@/errors/DreepError";

/**
 * A webhook delivery failed verification: the Dreep-Signature header is
 * missing or malformed, its timestamp is outside the tolerance, or the
 * signature doesn't match the body. `code` says which (see WEBHOOK_ERROR_CODE).
 * Respond 400 and don't act on the body.
 */
class DreepWebhookSignatureError extends DreepError {}

export default DreepWebhookSignatureError;
