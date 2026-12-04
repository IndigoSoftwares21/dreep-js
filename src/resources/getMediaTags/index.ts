import { buildApiPath } from "@/constants/api";
import { HTTP_METHOD } from "@/constants/http";
import type { ResourceParams } from "@/types/resource";
import type { MediaTags } from "@/types/tag";

export interface GetMediaTagsParams extends ResourceParams {
  id: string;
}

/**
 * A stored image's saved tags, and whether background tagging has finished.
 *
 * @example
 * const { tagStatus, tags } = await getMediaTags({ request, id: asset.id });
 */
const getMediaTags = ({ request, id, signal }: GetMediaTagsParams): Promise<MediaTags> =>
  request<MediaTags>({
    method: HTTP_METHOD.GET,
    path: buildApiPath.mediaTags(id),
    signal,
  });

export default getMediaTags;
