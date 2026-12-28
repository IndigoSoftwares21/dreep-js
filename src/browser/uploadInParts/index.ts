import uploadPart from "@/browser/uploadPart";
import { FALLBACK_CONTENT_TYPE, PART_CONCURRENCY, PART_SIZE_BYTES } from "@/constants/browserUpload";
import { CONTENT_TYPE, HEADER, HTTP_METHOD } from "@/constants/http";
import parseResponse from "@/http/parseResponse";
import sendRequest from "@/http/sendRequest";

interface UploadedPart {
  partNumber: number;
  etag: string;
}

interface UploadInPartsParams {
  uploadUrl: string;
  file: Blob;
  onSent: (bytes: number) => void;
  signal?: AbortSignal | undefined;
}

/**
 * Uploads a large file a few parts at a time, then joins them. Any failure, or
 * the caller cancelling, stops the other parts and drops what was stored.
 */
const uploadInParts = async ({ uploadUrl, file, onSent, signal }: UploadInPartsParams): Promise<void> => {
  const post = async <TResponse>(path: string, body: object): Promise<TResponse> => {
    const response = await sendRequest({
      url: `${uploadUrl}${path}`,
      method: HTTP_METHOD.POST,
      headers: { [HEADER.CONTENT_TYPE]: CONTENT_TYPE.JSON },
      body: JSON.stringify(body),
      signal,
    });
    return parseResponse<TResponse>({ response });
  };

  const { uploadId } = await post<{ uploadId: string }>("/multipart", {});
  const query = `?uploadId=${encodeURIComponent(uploadId)}`;

  const controller = new AbortController();
  const stopParts = (): void => controller.abort(signal?.reason);
  signal?.addEventListener("abort", stopParts);
  if (signal?.aborted) stopParts();

  const partCount = Math.ceil(file.size / PART_SIZE_BYTES);
  const sentByPart = new Array<number>(partCount).fill(0);
  const parts = new Array<UploadedPart>(partCount);
  let nextIndex = 0;

  const worker = async (): Promise<void> => {
    while (nextIndex < partCount) {
      const index = nextIndex;
      nextIndex += 1;
      const start = index * PART_SIZE_BYTES;

      parts[index] = await uploadPart<UploadedPart>({
        url: `${uploadUrl}/parts/${index + 1}${query}`,
        body: file.slice(start, start + PART_SIZE_BYTES),
        contentType: FALLBACK_CONTENT_TYPE,
        signal: controller.signal,
        onSent: (bytes) => {
          sentByPart[index] = bytes;
          onSent(sentByPart.reduce((total, sent) => total + sent, 0));
        },
      });
    }
  };

  try {
    await Promise.all(Array.from({ length: Math.min(PART_CONCURRENCY, partCount) }, worker));
    await post("/multipart/complete", { uploadId, parts });
  } catch (error) {
    stopParts();
    // Best effort: the caller needs the error that stopped the upload, not this one.
    void sendRequest({
      url: `${uploadUrl}/multipart${query}`,
      method: HTTP_METHOD.DELETE,
      headers: {},
    }).catch(() => undefined);
    throw error;
  } finally {
    signal?.removeEventListener("abort", stopParts);
  }
};

export default uploadInParts;
