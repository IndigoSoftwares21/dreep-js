import { buildApiPath } from "@/constants/api";
import { HTTP_METHOD } from "@/constants/http";
import type { ResourceParams } from "@/types/resource";
import type { IndexedMedia } from "@/types/search";

export interface IndexMediaParams extends ResourceParams {
  /** A stored image's id. */
  id: string;
}

/**
 * Indexes a stored image for findSimilarMedia and searchMedia. Charged per
 * image, unless the same image was indexed before. To index uploads as they
 * arrive, pass `autoIndex: true` to upload or presignUpload instead.
 *
 * @example
 * await indexMedia({ request, id: asset.id });
 */
const indexMedia = ({ request, id, signal }: IndexMediaParams): Promise<IndexedMedia> =>
  request<IndexedMedia>({
    method: HTTP_METHOD.POST,
    path: buildApiPath.mediaIndex(id),
    signal,
  });

export default indexMedia;
