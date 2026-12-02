import { timingSafeEqual } from "node:crypto";

interface IsSignatureEqualParams {
  expected: string;
  received: string;
}

/**
 * Constant-time comparison, so response timing can't be used to guess a valid
 * signature byte by byte. timingSafeEqual throws on unequal lengths, hence the
 * length check first (the length of a hex digest isn't a secret).
 */
const isSignatureEqual = ({
  expected,
  received,
}: IsSignatureEqualParams): boolean => {
  const expectedBuffer = Buffer.from(expected, "utf8");
  const receivedBuffer = Buffer.from(received, "utf8");

  return (
    expectedBuffer.length === receivedBuffer.length &&
    timingSafeEqual(expectedBuffer, receivedBuffer)
  );
};

export default isSignatureEqual;
