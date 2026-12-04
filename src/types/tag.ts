import type { TagSource, TagStatus } from "@/constants/tags";

/** A label found in an image. Names are lowercase; confidence is 0 to 100. */
export interface ImageTag {
  name: string;
  confidence: number;
}

/** A tag saved on a stored image. Your own tags have no confidence. */
export interface SavedTag {
  name: string;
  confidence: number | null;
  source: TagSource;
}

/** The result of tagImage, for an image that isn't stored in Dreep. */
export interface TaggedImage {
  tags: ImageTag[];
  /** True when the same image was tagged before; you weren't charged again. */
  cached: boolean;
}

/** A stored image's saved tags. */
export interface MediaTags {
  tags: SavedTag[];
  /** Null when tagging was never asked for. */
  tagStatus: TagStatus | null;
}

/** The result of tagMedia: the image's tags after tagging. */
export interface TaggedMedia extends MediaTags {
  cached: boolean;
}

export interface TagCount {
  name: string;
  /** How many images carry the tag. */
  imageCount: number;
}

export interface TagListing {
  tags: TagCount[];
}
