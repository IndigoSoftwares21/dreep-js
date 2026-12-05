import { API_PATH, QUERY_PARAM } from "@/constants/api";
import { HTTP_METHOD } from "@/constants/http";
import toSearchResults from "@/utils/toSearchResults";
import type { ResourceParams } from "@/types/resource";
import type { SearchListing, SearchResult } from "@/types/search";

export interface SearchMediaParams extends ResourceParams {
  /** What to find, in plain words, e.g. "red shoes on a white background". Up to 300 characters. */
  query: string;
  /** Up to 100. Defaults to 20. */
  limit?: number | undefined;
  /** Leave out matches scoring below this, 0 to 1. Text matches usually score 0.2 to 0.35. */
  minScore?: number | undefined;
}

/**
 * Finds the project's indexed images by a text description, best first.
 * Works without tags; only indexed images can match. Searching is free;
 * indexing is charged per image.
 *
 * @example
 * const results = await searchMedia({ request, query: "dog on a beach" });
 */
const searchMedia = ({
  request,
  query,
  limit,
  minScore,
  signal,
}: SearchMediaParams): Promise<SearchResult[]> =>
  request<SearchListing>({
    method: HTTP_METHOD.GET,
    path: API_PATH.MEDIA_SEARCH,
    query: {
      [QUERY_PARAM.SEARCH]: query,
      [QUERY_PARAM.LIMIT]: limit,
      [QUERY_PARAM.MIN_SCORE]: minScore,
    },
    signal,
  }).then((listing) => toSearchResults({ listing }));

export default searchMedia;
