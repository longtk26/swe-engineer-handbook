// Shapes of the local review routes (apps/api, /api/v1/review, only when REVIEW_ENABLED is on). F10.

export type TCommentStatus = "open" | "resolved";

export type TReviewComment = {
  id: string;
  /** The text the owner highlighted, as the page shows it. */
  quote: string;
  /** Up to 40 characters before and after the quote, to tell repeated text apart. */
  prefix: string;
  suffix: string;
  /** "Heading › Subheading" the quote sits under. */
  heading: string;
  body: string;
  status: TCommentStatus;
  createdAt: string;
  resolvedAt: string;
  /** The conversation after the first message (body): follow-ups from the owner, replies from claude or agy. */
  thread: TMessage[];
};

export type TMessage = { by: "owner" | "claude" | "agy"; text: string; at: string };

export type TFixMode = "answer" | "fix";

export type TReviewState = {
  path: string;
  /** The page's frontmatter status; empty for a section overview, which has none. */
  status: string;
  canApprove: boolean;
  comments: TReviewComment[];
};

export type TNewComment = Pick<TReviewComment, "quote" | "prefix" | "suffix" | "heading" | "body">;

export type TFixRun = {
  path: string;
  summary: string;
  notes: string[];
  /** Conversations the agent replied to; comments still open after the run (-1 when it failed). */
  replied: number;
  stillOpen: number;
  error?: string;
};

/** The comment agent's run (apps/interview, /api/review/fix): one at a time. */
export type TFixJob = {
  state: "idle" | "running" | "done" | "failed";
  id?: string;
  mode?: TFixMode;
  /** The comments it is working on now. */
  commentIds?: string[];
  brain?: string;
  model?: string;
  pages?: string[];
  current?: string;
  comments?: number;
  done?: TFixRun[];
  error?: string;
  /** Unix seconds. */
  startedAt?: number;
  finishedAt?: number;
};

export type TFixer = { job: TFixJob; brains: string[]; defaultBrain: string };

/** Server actions return errors as values, so the review bar can show the API's message. */
export type TReviewResult<T> = { ok: true; data: T } | { ok: false; error: string };
