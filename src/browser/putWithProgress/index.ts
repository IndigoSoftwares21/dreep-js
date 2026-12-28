import createStallTimer from "@/browser/createStallTimer";
import { ERROR_MESSAGE } from "@/constants/errors";
import { HEADER, HTTP_METHOD } from "@/constants/http";
import DreepConnectionError from "@/errors/DreepConnectionError";
import parseResponse from "@/http/parseResponse";
import type { UploadXhr } from "@/types/xhr";

export interface PutWithProgressParams {
  url: string;
  body: Blob;
  contentType: string;
  onSent: (bytes: number) => void;
  signal?: AbortSignal | undefined;
}

/**
 * PUTs a file with XMLHttpRequest, because fetch can't report upload progress.
 * The response goes through the same parsing and typed errors as every other
 * request in the SDK.
 */
const putWithProgress = <TResponse>({
  url,
  body,
  contentType,
  onSent,
  signal,
}: PutWithProgressParams): Promise<TResponse> =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DreepConnectionError(ERROR_MESSAGE.REQUEST_ABORTED, { cause: signal.reason }));
      return;
    }

    const { XMLHttpRequest } = globalThis as unknown as { XMLHttpRequest: new () => UploadXhr };
    const xhr = new XMLHttpRequest();
    let isStalled = false;

    const stallTimer = createStallTimer(() => {
      isStalled = true;
      xhr.abort();
    });
    const onAbort = (): void => xhr.abort();
    const cleanUp = (): void => {
      stallTimer.stop();
      signal?.removeEventListener("abort", onAbort);
    };

    xhr.upload.onprogress = ({ loaded }) => {
      stallTimer.touch();
      onSent(loaded);
    };
    // Every byte is sent: waiting for the reply from here on isn't a stall.
    xhr.upload.onload = stallTimer.stop;

    xhr.onload = () => {
      cleanUp();
      // A 204 response isn't allowed a body, not even an empty string.
      const response = new Response(xhr.responseText || null, { status: xhr.status });
      parseResponse<TResponse>({ response }).then(resolve, reject);
    };
    xhr.onerror = () => {
      cleanUp();
      reject(new DreepConnectionError(ERROR_MESSAGE.REQUEST_FAILED));
    };
    xhr.onabort = () => {
      cleanUp();
      reject(
        isStalled
          ? new DreepConnectionError(ERROR_MESSAGE.UPLOAD_STALLED)
          : new DreepConnectionError(ERROR_MESSAGE.REQUEST_ABORTED, { cause: signal?.reason }),
      );
    };

    signal?.addEventListener("abort", onAbort);
    xhr.open(HTTP_METHOD.PUT, url);
    xhr.setRequestHeader(HEADER.CONTENT_TYPE, contentType);
    stallTimer.touch();
    xhr.send(body);
  });

export default putWithProgress;
