import { API_PATH, QUERY_PARAM } from "@/constants/api";
import { HTTP_METHOD } from "@/constants/http";
import type { ResourceParams } from "@/types/resource";
import type { TagCount, TagListing } from "@/types/tag";

export interface ListTagsParams extends ResourceParams {
  /** Only tags starting with this text, for autocomplete. */
  search?: string | undefined;
  /** Up to 200. Defaults to 50. */
  limit?: number | undefined;
}

/**
 * The project's tags with how many images carry each, most used first.
 *
 * @example
 * const tags = await listTags({ request, search: "sne" });
 */
const listTags = ({ request, search, limit, signal }: ListTagsParams): Promise<TagCount[]> =>
  request<TagListing>({
    method: HTTP_METHOD.GET,
    path: API_PATH.TAGS,
    query: {
      [QUERY_PARAM.SEARCH]: search,
      [QUERY_PARAM.LIMIT]: limit,
    },
    signal,
  }).then((listing) => listing.tags);

export default listTags;
