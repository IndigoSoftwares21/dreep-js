import type { AssetStatus } from "@/constants/storage";
import type { DocumentFormat, ImageFormat } from "@/types/transform";

/** What convertDocument can produce: a document format, or a PDF page as an image. */
export type ConvertFormat = DocumentFormat | Extract<ImageFormat, "png" | "jpeg">;

/** A converted document, saved as a new asset. */
export interface ConvertedDocument {
  id: string;
  /** Ready-to-use delivery URL. Answers 202 while `status` is `processing`. */
  url: string;
  /** The original name with the new extension, e.g. `contract.pdf`. */
  filename: string;
  format: string;
  mimetype: string;
  /** 0 while still processing. */
  sizeBytes: number;
  /** `ready`, or `processing` when the conversion took longer than the request waited. */
  status: AssetStatus;
  folderId: string;
}
