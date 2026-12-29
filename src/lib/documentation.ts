/** Shapes only. The guides themselves are in documentation.server.ts, so they reach nobody who may not read them. */
export type DocumentationTopic = {
  slug: string;
  title: string;
  status: string;
  text: string;
  steps: string[];
  /** Shown only because the reader is an admin. */
  adminOnly: boolean;
};

export type DocumentationGroup = { title: string; topics: DocumentationTopic[] };
