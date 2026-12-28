import { PERCENT_BEFORE_ACCEPTED, PERCENT_COMPLETE } from "@/constants/browserUpload";

interface CreateProgressReporterParams {
  totalBytes: number;
  onProgress?: ((percent: number) => void) | undefined;
}

/**
 * Turns bytes sent into whole percentages. Repeats are dropped, and a retry
 * that starts a part again never moves the number backwards.
 */
const createProgressReporter = ({ totalBytes, onProgress }: CreateProgressReporterParams) => {
  let highest = -1;

  const report = (percent: number): void => {
    if (percent <= highest) return;
    highest = percent;
    onProgress?.(percent);
  };

  return {
    sent: (bytes: number): void => {
      if (totalBytes === 0) return;
      const percent = Math.floor((bytes / totalBytes) * PERCENT_COMPLETE);
      report(Math.min(PERCENT_BEFORE_ACCEPTED, percent));
    },
    complete: (): void => report(PERCENT_COMPLETE),
  };
};

export default createProgressReporter;
