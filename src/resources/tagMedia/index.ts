import { buildApiPath } from "@/constants/api";
import { HTTP_METHOD } from "@/constants/http";
import type { ResourceParams } from "@/types/resource";
import type { TaggedMedia } from "@/types/tag";

export interface TagMediaParams extends ResourceParams {
  /** A stored image's id. */
  id: string;
}

/**
 * Tags a stored image now and saves the tags on it. Charged per image, unless
 * the same image was tagged before. Tags you set yourself are kept.
 *
 * @example
 * const { tags } = await tagMedia({ request, id: asset.id });
 */
const tagMedia = ({ request, id, signal }: TagMediaParams): Promise<TaggedMedia> =>
  request<TaggedMedia>({
    method: HTTP_METHOD.POST,
    path: buildApiPath.mediaTags(id),
    signal,
  });

export default tagMedia;
