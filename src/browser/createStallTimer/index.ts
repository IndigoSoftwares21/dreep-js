import { UPLOAD_STALL_TIMEOUT_MS } from "@/constants/browserUpload";

/**
 * Calls onStall when touch() hasn't been called for a while. A dropped
 * connection otherwise leaves the request, and its progress bar, hanging.
 */
const createStallTimer = (onStall: () => void) => {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const stop = (): void => clearTimeout(timer);
  const touch = (): void => {
    stop();
    timer = setTimeout(onStall, UPLOAD_STALL_TIMEOUT_MS);
  };

  return { touch, stop };
};

export default createStallTimer;
