// Shapes returned by the handbook API (apps/api, /api/v1).

export type TStatus = "approved" | "draft" | "needs-rewrite" | "not-started" | "covered-elsewhere";

export type TProgress = {
  approved: number;
  draft: number;
  needsRewrite: number;
  notStarted: number;
  total: number;
};

export type TTrackSummary = {
  slug: string;
  title: string;
  description: string;
  roadmapUrl: string;
  sectionCount: number;
  progress: TProgress;
};

export type TCoveredIn = {
  label: string;
  track?: string;
  section?: string;
  slug?: string;
};

export type TConceptSummary = {
  slug: string;
  title: string;
  group: string;
  covers: string[];
  status: TStatus;
  hasPage: boolean;
  coveredIn: TCoveredIn | null;
};

export type TSectionSummary = {
  slug: string;
  number: string;
  title: string;
  description: string;
  hasOverview: boolean;
  progress: TProgress;
  concepts: TConceptSummary[];
};

export type TTrack = TTrackSummary & {
  sections: TSectionSummary[];
};

export type TPageRef = {
  track: string;
  section: string;
  slug?: string;
  title: string;
};

export type TPage = {
  kind: "concept" | "section";
  track: { slug: string; title: string };
  section: { slug: string; number: string; title: string };
  slug?: string;
  title: string;
  group?: string;
  status?: TStatus;
  lastReviewed: string | null;
  roadmapUrl: string;
  covers: string[];
  body: string | null;
  previous: TPageRef | null;
  next: TPageRef | null;
  sourcePath: string;
};
