import { API_PATH, BODY_FIELD } from "@/constants/api";
import { HTTP_METHOD } from "@/constants/http";
import buildFormData from "@/utils/buildFormData";
import type { BackgroundRemovedAsset } from "@/types/asset";
import type { FolderTarget, ResourceParams } from "@/types/resource";
import type { CutoutFormat } from "@/types/transform";
import type { UploadFile } from "@/types/upload";

export interface RemoveBackgroundParams extends ResourceParams, FolderTarget {
  file: UploadFile;
  filename?: string | undefined;
  /** `png` (default) or `webp`. Both keep the transparency; webp is smaller. */
  format?: CutoutFormat | undefined;
}

/**
 * Cuts the subject out of an image and stores it as a new asset.
 *
 * The alpha channel is kept rather than flattened, so one removal serves any
 * number of background colours as ordinary transforms — pass `bg` to url().
 *
 * @example
 * const asset = await removeBackground({ request, file });
 */
const removeBackground = ({
  request,
  file,
  filename,
  format,
  folder,
  folderId,
  autoCreateFolders,
  signal,
}: RemoveBackgroundParams): Promise<BackgroundRemovedAsset> =>
  buildFormData({
    file,
    filename,
    fields: {
      [BODY_FIELD.FORMAT]: format,
      [BODY_FIELD.FOLDER]: folder,
      [BODY_FIELD.FOLDER_ID]: folderId,
      [BODY_FIELD.AUTO_CREATE_FOLDERS]: autoCreateFolders,
    },
  })
    .then((formData) =>
      request<{ asset: BackgroundRemovedAsset }>({
        method: HTTP_METHOD.POST,
        path: API_PATH.BG_REMOVE,
        formData,
        signal,
      }),
    )
    // The API wraps the result as { asset }.
    .then(({ asset }) => asset);

export default removeBackground;
