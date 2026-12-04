/** Where an image's search indexing has got to. Absent when indexing was never asked for. */
export const INDEX_STATUS = {
    /** Queued, or waiting for the upload to finish. */
    PENDING: "pending",
    DONE: "done",
    FAILED: "failed",
    /** The account had no credit left for indexing. */
    SKIPPED: "skipped",
} as const;

export type IndexStatus = (typeof INDEX_STATUS)[keyof typeof INDEX_STATUS];
