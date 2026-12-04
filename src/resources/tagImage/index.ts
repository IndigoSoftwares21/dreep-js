import { API_PATH, BODY_FIELD } from "@/constants/api";
import { HTTP_METHOD } from "@/constants/http";
import buildFormData from "@/utils/buildFormData";
import type { ResourceParams } from "@/types/resource";
import type { TaggedImage } from "@/types/tag";
import type { UploadFile } from "@/types/upload";

export interface TagImageParams extends ResourceParams {
  file: UploadFile;
  filename?: string | undefined;
  /** Leave out tags Dreep is less sure of than this, from 0 to 100. */
  minConfidence?: number | undefined;
}

/**
 * Tags an image without storing it. Charged per image, unless the same image
 * was tagged before. To keep tags on a stored image, use tagMedia.
 *
 * @example
 * const { tags } = await tagImage({ request, file, minConfidence: 80 });
 * tags.map((tag) => tag.name); // ["sneaker", "shoe", "red"]
 */
const tagImage = ({
  request,
  file,
  filename,
  minConfidence,
  signal,
}: TagImageParams): Promise<TaggedImage> =>
  buildFormData({
    file,
    filename,
    fields: { [BODY_FIELD.MIN_CONFIDENCE]: minConfidence },
  }).then((formData) =>
    request<TaggedImage>({
      method: HTTP_METHOD.POST,
      path: API_PATH.IMAGE_TAGGING,
      formData,
      signal,
    }),
  );

export default tagImage;
