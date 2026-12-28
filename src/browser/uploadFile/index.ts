import createProgressReporter from "@/browser/createProgressReporter";
import uploadInParts from "@/browser/uploadInParts";
import uploadPart from "@/browser/uploadPart";
import { FALLBACK_CONTENT_TYPE, PART_UPLOAD_THRESHOLD_BYTES } from "@/constants/browserUpload";
import { ERROR_MESSAGE } from "@/constants/errors";
import DreepError from "@/errors/DreepError";

export interface UploadFileParams {
  /** The `uploadUrl` your server got from presignUpload(). */
  uploadUrl: string;
  /** A File from an input or drop, or any Blob. */
  file: Blob;
  /** Defaults to the file's own type. Must match the one you presigned with. */
  contentType?: string | undefined;
  /** Called with a whole number from 0 to 100. It never goes backwards. */
  onProgress?: ((percent: number) => void) | undefined;
  /** Cancels the upload. */
  signal?: AbortSignal | undefined;
}

/**
 * Uploads a file from the browser to a presigned URL, reporting progress. Files
 * over 50 MB go up in parts, and failed requests are tried again.
 *
 * No API key is involved. Your server presigns the upload before this and
 * confirms it after.
 *
 * @example
 * await uploadFile({ uploadUrl, file, onProgress: (percent) => setProgress(percent) });
 */
const uploadFile = async ({
  uploadUrl,
  file,
  contentType,
  onProgress,
  signal,
}: UploadFileParams): Promise<void> => {
  if (!("XMLHttpRequest" in globalThis)) throw new DreepError(ERROR_MESSAGE.NOT_A_BROWSER);
  // An empty URL would send the file to the page the user is on.
  if (!uploadUrl) throw new DreepError(ERROR_MESSAGE.MISSING_UPLOAD_URL);

  const progress = createProgressReporter({ totalBytes: file.size, onProgress });

  if (file.size > PART_UPLOAD_THRESHOLD_BYTES) {
    await uploadInParts({ uploadUrl, file, onSent: progress.sent, signal });
  } else {
    await uploadPart<void>({
      url: uploadUrl,
      body: file,
      contentType: contentType || file.type || FALLBACK_CONTENT_TYPE,
      onSent: progress.sent,
      signal,
    });
  }

  progress.complete();
};

export default uploadFile;
