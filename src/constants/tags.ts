/** Where an image's tagging has got to. Absent when tagging was never asked for. */
export const TAG_STATUS = {
    /** Queued, or waiting for the upload to finish. */
    PENDING: "pending",
    DONE: "done",
    FAILED: "failed",
    /** The account had no credit left for tagging. */
    SKIPPED: "skipped",
} as const;

export type TagStatus = (typeof TAG_STATUS)[keyof typeof TAG_STATUS];

/** Who added a tag: Dreep's AI, or you through setMediaTags. */
export const TAG_SOURCE = {
    AI: "ai",
    MANUAL: "manual",
} as const;

export type TagSource = (typeof TAG_SOURCE)[keyof typeof TAG_SOURCE];

/** How listMedia combines several tags. */
export const TAG_MATCH = {
    /** Images carrying every tag. */
    ALL: "all",
    /** Images carrying at least one. */
    ANY: "any",
} as const;

export type TagMatch = (typeof TAG_MATCH)[keyof typeof TAG_MATCH];
