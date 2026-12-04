import type { IndexStatus } from "@/constants/search";
import type { MediaListItem } from "@/types/asset";

/** The result of indexMedia. */
export interface IndexedMedia {
  indexStatus: IndexStatus;
  /** True when the same image was indexed before; you weren't charged again. */
  cached: boolean;
}

/** An image found by searchMedia or findSimilarMedia. */
export interface SearchResult extends MediaListItem {
  tags: string[];
  /**
   * How close the match is, up to 1. Similar images usually score 0.8 and
   * up; text matches score much lower, usually 0.2 to 0.35.
   */
  score: number;
}

export interface SearchListing {
  assets: SearchResult[];
}
