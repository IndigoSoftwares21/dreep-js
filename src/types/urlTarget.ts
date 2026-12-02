/**
 * Anything url() accepts: an asset from the API, or a URL it previously
 * returned that the caller stored.
 */
export type UrlTarget = { url: string } | string;

/** signedUrl() additionally needs the id — the signature is computed over it. */
export interface SignableAsset {
    id: string;
    url: string;
}

/**
 * A file in a connected bucket, served by its path.
 *
 * `baseUrl` is where the bucket is served: the project's custom domain
 * (`https://images.acme.com`) or its Dreep path (`https://cdn.dreep.cloud/<projectSlug>`).
 * `key` is the object's key in the bucket, unencoded (`products/summer sale/1.jpg`).
 */
export interface BucketTarget {
    baseUrl: string;
    key: string;
}
