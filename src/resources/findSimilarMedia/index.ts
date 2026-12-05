import { buildApiPath, QUERY_PARAM } from "@/constants/api";
import { HTTP_METHOD } from "@/constants/http";
import toSearchResults from "@/utils/toSearchResults";
import type { ResourceParams } from "@/types/resource";
import type { SearchListing, SearchResult } from "@/types/search";

export interface FindSimilarMediaParams extends ResourceParams {
  /** An indexed image's id. The image itself isn't returned. */
  id: string;
  /** Up to 100. Defaults to 20. */
  limit?: number | undefined;
  /** Leave out matches scoring below this, 0 to 1. */
  minScore?: number | undefined;
}

/**
 * The project's indexed images that look most like this one, best first.
 * The image must be indexed first. Searching is free; indexing is charged
 * per image.
 *
 * @example
 * const matches = await findSimilarMedia({ request, id: asset.id, limit: 8 });
 */
const findSimilarMedia = ({
  request,
  id,
  limit,
  minScore,
  signal,
}: FindSimilarMediaParams): Promise<SearchResult[]> =>
  request<SearchListing>({
    method: HTTP_METHOD.GET,
    path: buildApiPath.mediaSimilar(id),
    query: {
      [QUERY_PARAM.LIMIT]: limit,
      [QUERY_PARAM.MIN_SCORE]: minScore,
    },
    signal,
  }).then((listing) => toSearchResults({ listing }));

export default findSimilarMedia;
