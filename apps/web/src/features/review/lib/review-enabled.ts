import "server-only";

/**
 * Local review (F10) is on only when REVIEW_ENABLED is set, which make run, make be and make fe do on
 * your machine. The public site on Vercel never sets it, so it never shows a review control.
 */
export function isReviewEnabled(): boolean {
  return /^(true|1|yes|on)$/i.test(process.env.REVIEW_ENABLED ?? "");
}
