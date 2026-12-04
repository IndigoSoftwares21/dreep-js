import { buildApiPath, BODY_FIELD } from "@/constants/api";
import { HTTP_METHOD } from "@/constants/http";
import type { ResourceParams } from "@/types/resource";
import type { SavedTag } from "@/types/tag";

export interface SetMediaTagsParams extends ResourceParams {
  id: string;
  /**
   * The image's complete tag list; anything not in it is removed. Up to 50
   * tags of letters, numbers, spaces and hyphens, stored lowercase.
   */
  tags: string[];
}

/**
 * Replaces a stored image's tags with your own list. Free. Pass an empty list
 * to remove every tag.
 *
 * @example
 * await setMediaTags({ request, id: asset.id, tags: ["red shoe", "summer sale"] });
 */
const setMediaTags = ({
  request,
  id,
  tags,
  signal,
}: SetMediaTagsParams): Promise<SavedTag[]> =>
  request<{ tags: SavedTag[] }>({
    method: HTTP_METHOD.PUT,
    path: buildApiPath.mediaTags(id),
    body: { [BODY_FIELD.TAGS]: tags },
    signal,
  }).then((result) => result.tags);

export default setMediaTags;
