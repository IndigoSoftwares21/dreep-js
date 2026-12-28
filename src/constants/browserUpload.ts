const MIB = 1024 * 1024;

/** Files above this go up in parts, so a dropped connection only costs one part. */
export const PART_UPLOAD_THRESHOLD_BYTES = 50 * MIB;

/** Storage needs every part but the last to be the same size, at least 5 MiB. */
export const PART_SIZE_BYTES = 10 * MIB;

export const PART_CONCURRENCY = 4;

/** Retries after the first attempt, for each PUT. */
export const UPLOAD_RETRY_ATTEMPTS = 3;

export const UPLOAD_RETRY_BASE_DELAY_MS = 1_000;

/** An upload that sends no bytes for this long is treated as a dead connection. */
export const UPLOAD_STALL_TIMEOUT_MS = 60_000;

/** Used when neither the caller nor the file says what the content type is. */
export const FALLBACK_CONTENT_TYPE = "application/octet-stream";

/** Held here until Dreep has accepted the file, so 100 always means it worked. */
export const PERCENT_BEFORE_ACCEPTED = 99;

export const PERCENT_COMPLETE = 100;
