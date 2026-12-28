import { HTTP_STATUS } from "@/constants/http";
import DreepError from "@/errors/DreepError";

/**
 * Sending the same bytes to the same upload URL again is safe, so network
 * failures, stalls, rate limits and server errors are worth another try. Any
 * other 4xx would only be refused again.
 */
const isRetryableUpload = (error: unknown): boolean => {
  if (!(error instanceof DreepError)) return false;

  return (
    error.status === undefined ||
    error.status === HTTP_STATUS.TOO_MANY_REQUESTS ||
    error.status >= HTTP_STATUS.INTERNAL_SERVER_ERROR
  );
};

export default isRetryableUpload;
