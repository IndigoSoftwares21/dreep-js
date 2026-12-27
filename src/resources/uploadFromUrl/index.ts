import { API_PATH, BODY_FIELD, QUERY_PARAM } from "@/constants/api";
import { UPLOAD_FROM_URL_TIMEOUT_MS } from "@/constants/defaults";
import { HTTP_METHOD } from "@/constants/http";
import toTransformQuery from "@/utils/toTransformQuery";
import type { Asset } from "@/types/asset";
import type { FolderTarget, ResourceParams } from "@/types/resource";
import type { ImageUploadTransform } from "@/types/upload";

export interface UploadFromUrlParams extends ResourceParams, FolderTarget {
    /** Public http(s) link that points straight at an image. */
    url: string | URL;
    /** Full S3-style object key. Mutually exclusive with folder. */
    key?: string | undefined;
    /** Applied before storage — the transformed result is what gets stored. */
    transform?: ImageUploadTransform | undefined;
    /** A saved preset, applied instead of individual transform fields. */
    presetKey?: string | undefined;
    /** Tag the image in the background once it's stored. Charged per image. */
    autoTag?: boolean | undefined;
    /** Index the image for similar and text search once it's stored. Charged per image. */
    autoIndex?: boolean | undefined;
}

/**
 * Stores an image from a link. Dreep downloads it, so the bytes never pass
 * through your server.
 *
 * @example
 * const asset = await uploadFromUrl({ request, url: "https://example.com/cat.jpg" });
 * asset.url;
 */
const uploadFromUrl = ({
    request,
    url,
    folder,
    key,
    folderId,
    autoCreateFolders,
    transform,
    presetKey,
    autoTag,
    autoIndex,
    signal,
}: UploadFromUrlParams): Promise<Asset> =>
    request<Asset>({
        method: HTTP_METHOD.POST,
        path: API_PATH.UPLOAD_FROM_URL,
        body: {
            ...toTransformQuery({ transform }),
            [BODY_FIELD.URL]: String(url),
            [BODY_FIELD.FOLDER]: folder,
            [BODY_FIELD.KEY]: key,
            [BODY_FIELD.FOLDER_ID]: folderId,
            [BODY_FIELD.AUTO_CREATE_FOLDERS]: autoCreateFolders,
            [QUERY_PARAM.PRESET]: presetKey ?? transform?.preset,
            [BODY_FIELD.AUTO_TAG]: autoTag,
            [BODY_FIELD.AUTO_INDEX]: autoIndex,
        },
        timeoutMs: UPLOAD_FROM_URL_TIMEOUT_MS,
        signal,
    });

export default uploadFromUrl;
