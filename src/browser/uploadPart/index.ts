import isRetryableUpload from "@/browser/isRetryableUpload";
import putWithProgress, { type PutWithProgressParams } from "@/browser/putWithProgress";
import { UPLOAD_RETRY_ATTEMPTS, UPLOAD_RETRY_BASE_DELAY_MS } from "@/constants/browserUpload";
import withRetry from "@/http/withRetry";

/** Sends one part, or a whole small file, trying again when the failure may pass. */
const uploadPart = <TResponse>({
  url,
  body,
  contentType,
  onSent,
  signal,
}: PutWithProgressParams): Promise<TResponse> =>
  withRetry({
    run: () => putWithProgress<TResponse>({ url, body, contentType, onSent, signal }),
    shouldRetry: (error) => !signal?.aborted && isRetryableUpload(error),
    attempts: UPLOAD_RETRY_ATTEMPTS,
    baseDelayMs: UPLOAD_RETRY_BASE_DELAY_MS,
  });

export default uploadPart;
