// Search and share tags shared by every public page.
// The site address is fixed: never build it from the incoming request.
export const SITE_URL = "https://joinsixm.com";

type PageHead = {
  title: string;
  description: string;
  /** Path of the page on the site, starting with "/". */
  path: string;
  type?: "website" | "article";
  card?: "summary" | "summary_large_image";
};

export function pageUrl(path: string) {
  return `${SITE_URL}${path}`;
}

export function pageHead({ title, description, path, type = "website", card = "summary" }: PageHead) {
  const url = pageUrl(path);
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: type },
      { property: "og:url", content: url },
      { property: "og:site_name", content: "SIXM" },
      { name: "twitter:card", content: card },
    ],
    links: [{ rel: "canonical", href: url }],
  };
}
