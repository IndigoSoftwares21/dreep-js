import type { ImageFormat, TransformParams } from "@/types/transform";

/**
 * Anything acceptable as an upload source.
 *
 * A Node `Readable` satisfies AsyncIterable<Uint8Array>, so it is covered
 * without the SDK importing anything from node:stream.
 */
export type UploadFile = Blob | Uint8Array | AsyncIterable<Uint8Array>;

/** Transforms that can be applied to an image before it's stored. */
export type ImageUploadTransform = Pick<
    TransformParams,
    "width" | "height" | "fit" | "quality" | "gravity" | "dpr" | "rotate" | "blur" | "bg" | "radius" | "preset"
> & { format?: ImageFormat };
