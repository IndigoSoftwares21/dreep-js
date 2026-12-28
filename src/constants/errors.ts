/** Machine-readable codes the API returns in an error body's `data.code`. */
export const ERROR_CODE = {
    LIMIT_EXCEEDED: "LIMIT_EXCEEDED",
} as const;

/** Codes on a DreepWebhookSignatureError, for telling the failures apart. */
export const WEBHOOK_ERROR_CODE = {
    MISSING_SIGNATURE: "WEBHOOK_MISSING_SIGNATURE",
    MALFORMED_SIGNATURE: "WEBHOOK_MALFORMED_SIGNATURE",
    TIMESTAMP_OUT_OF_TOLERANCE: "WEBHOOK_TIMESTAMP_OUT_OF_TOLERANCE",
    SIGNATURE_MISMATCH: "WEBHOOK_SIGNATURE_MISMATCH",
} as const;

/** Messages for failures the SDK raises itself, before any request is sent. */
export const ERROR_MESSAGE = {
    MISSING_API_KEY: "An apiKey is required to create a Dreep client.",
    BROWSER_RUNTIME:
        "The Dreep client must not run in a browser — an API key is a full-project credential. Use presignUpload() from your server instead.",
    MISSING_SIGNING_SECRET:
        "signedUrl() and signedBucketUrl() require a signingSecret in the client config. Find it on the API Keys page of your dashboard.",
    MISSING_BUCKET_KEY: "signedBucketUrl() needs the file's key in the bucket, e.g. \"products/1.jpg\".",
    REQUEST_ABORTED: "The request was aborted.",
    REQUEST_FAILED: "The request failed before a response was received.",
    UNKNOWN: "The request failed.",
    UPLOAD_STALLED: "The upload stalled. Check your connection and try again.",
    MISSING_UPLOAD_URL:
        "uploadFile() needs the uploadUrl from presignUpload(). There isn't one when alreadyExists is true, because there's nothing left to upload.",
    NOT_A_BROWSER: "uploadFile() only works in a browser. On a server, use dreep.upload() instead.",
    MISSING_WEBHOOK_SECRET:
        "verifyWebhook() needs the endpoint's signing secret (whsec_…). It's shown once when you add the endpoint in the dashboard.",
    WEBHOOK_PAYLOAD_NOT_RAW:
        "verifyWebhook() needs the raw request body as a string or Buffer, exactly as received. Parsed JSON can't be verified: re-serialising it changes the bytes that were signed.",
    WEBHOOK_PAYLOAD_NOT_JSON: "The webhook signature is valid, but the body isn't JSON.",
    WEBHOOK_MISSING_SIGNATURE: "The Dreep-Signature header is missing.",
    WEBHOOK_MALFORMED_SIGNATURE: "The Dreep-Signature header isn't in the form t=<timestamp>,v1=<signature>.",
    WEBHOOK_TIMESTAMP_OUT_OF_TOLERANCE:
        "The webhook signature's timestamp is too far from the current time. Check the server clock, or this may be a replayed request.",
    WEBHOOK_SIGNATURE_MISMATCH:
        "The webhook signature doesn't match. Check the endpoint secret and that the body wasn't parsed or changed before verifying.",
} as const;
