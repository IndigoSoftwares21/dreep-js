/** Events Dreep sends to a project's webhook endpoints. */
export const WEBHOOK_EVENT = {
    ASSET_READY: "asset.ready",
    ASSET_FAILED: "asset.failed",
    ASSET_DELETED: "asset.deleted",
    CONVERSION_COMPLETED: "conversion.completed",
    CONVERSION_FAILED: "conversion.failed",
    VIDEO_VARIANT_READY: "video.variant.ready",
    VIDEO_VARIANT_FAILED: "video.variant.failed",
    BG_REMOVE_COMPLETED: "bg_remove.completed",
    IMPORT_COMPLETED: "import.completed",
    IMPORT_FAILED: "import.failed",
    USAGE_LIMIT_REACHED: "usage.limit_reached",
    /** Sent only by "Send test event" in the dashboard. Never subscribable. */
    TEST: "webhook.test",
} as const;

export type WebhookEventType = (typeof WEBHOOK_EVENT)[keyof typeof WEBHOOK_EVENT];

/** Headers on every delivery. Node lowercases them on `req.headers`. */
export const WEBHOOK_HEADER = {
    SIGNATURE: "Dreep-Signature",
    EVENT_ID: "Dreep-Event-Id",
    EVENT_TYPE: "Dreep-Event-Type",
    DELIVERY_ID: "Dreep-Delivery-Id",
} as const;

/**
 * The parts of `Dreep-Signature`: `t=<unix seconds>,v1=<hex>`. Must match
 * dreep_server/src/services/webhooks/buildWebhookSignature.
 */
export const WEBHOOK_SIGNATURE_PART = {
    SEPARATOR: ",",
    KEY_VALUE_SEPARATOR: "=",
    TIMESTAMP: "t",
    VERSION: "v1",
} as const;

/** Joins the timestamp and the raw body in the signed content: `<t>.<body>`. */
export const WEBHOOK_SIGNED_CONTENT_SEPARATOR = ".";

/**
 * How far the signature's timestamp may be from now, in either direction,
 * before a delivery is rejected as a replay. Same default as the API's
 * reference verifier (verifyWebhookSignature).
 */
export const WEBHOOK_DEFAULT_TOLERANCE_SECONDS = 5 * 60;
