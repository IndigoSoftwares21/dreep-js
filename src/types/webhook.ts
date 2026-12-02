import type { AssetStatus } from "@/constants/storage";
import type { WebhookEventType } from "@/constants/webhooks";

/** The asset an `asset.*`, conversion, video or background removal event is about. */
export interface WebhookAsset {
  id: string;
  type: "image" | "file";
  folderId: string | null;
  filename: string;
  mimetype: string;
  /** The image format, e.g. `webp`. Null for files. */
  format: string | null;
  sizeBytes: number | null;
  /** Null for files. */
  width: number | null;
  height: number | null;
  status: AssetStatus;
  url: string;
  /** ISO 8601, UTC. */
  createdAt: string | null;
}

export interface WebhookAssetData {
  asset: WebhookAsset;
}

/** `conversion.failed`. `error` is `unconvertible`, `page_out_of_range` or `conversion_failed`. */
export interface WebhookConversionFailedData {
  asset: WebhookAsset;
  error: string;
}

/** `asset.deleted`. The asset is gone, so only what identified it is sent. */
export interface WebhookAssetDeletedData {
  asset: Pick<WebhookAsset, "id" | "type">;
}

/** `import.completed` / `import.failed`. A partial import is `completed`, with a `failed` count. */
export interface WebhookImportData {
  importJob: {
    id: string;
    provider: "cloudinary" | "s3" | "r2";
    status: "completed" | "failed";
    total: number;
    succeeded: number;
    failed: number;
  };
}

/** `usage.limit_reached`. Sent at most once a day per project, feature and limit. */
export interface WebhookUsageLimitData {
  /** The plan feature that ran out, e.g. `storage_bytes`. */
  featureKey: string;
  limit: number | null;
  used: number;
}

/** `webhook.test`, from "Send test event" in the dashboard. */
export interface WebhookTestData {
  message: string;
  endpointId: string;
}

/** What each event type carries in `data`. */
export interface WebhookEventDataMap {
  "asset.ready": WebhookAssetData;
  "asset.failed": WebhookAssetData;
  "asset.deleted": WebhookAssetDeletedData;
  "conversion.completed": WebhookAssetData;
  "conversion.failed": WebhookConversionFailedData;
  "video.variant.ready": WebhookAssetData;
  "video.variant.failed": WebhookAssetData;
  "bg_remove.completed": WebhookAssetData;
  "import.completed": WebhookImportData;
  "import.failed": WebhookImportData;
  "usage.limit_reached": WebhookUsageLimitData;
  "webhook.test": WebhookTestData;
}

/**
 * The body of every webhook delivery. Narrow on `type` to get the matching
 * `data`. `id` is the same on every retry and resend of an event, so it's the
 * key to dedupe on.
 */
export type DreepWebhookEvent<T extends WebhookEventType = WebhookEventType> = {
  [K in T]: {
    id: string;
    type: K;
    /** When the event happened, ISO 8601, UTC. */
    createdAt: string;
    projectId: string;
    data: WebhookEventDataMap[K];
  };
}[T];
