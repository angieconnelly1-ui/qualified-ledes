import { getCollection, type CollectionEntry } from 'astro:content';
export type Guide = CollectionEntry<'guides'>;

// Guides that live on angieconnelly.com, so the two sites don't compete for the same searches.
export const EXTERNAL_GUIDES: Record<string, { title: string; url: string; description: string }> = {
  local: {
    title: 'Google Business Profile suspended? How to get reinstated',
    url: 'https://angieconnelly.com/insights/google-business-profile-suspended',
    description: "What to fix first, which documents Google accepts and how the appeal works, on Angie's site.",
  },
  nonprofit: {
    title: 'Google Ad Grants for nonprofits: the full guide',
    url: 'https://angieconnelly.com/insights/google-ad-grants-for-nonprofits',
    description: "Who qualifies, how to apply and the rules that keep the grant active, on Angie's site.",
  },
};
export async function getGuides(): Promise<Guide[]> {
  const all = await getCollection('guides', (g) => !g.data.draft);
  return all.sort((a, b) => b.data.updated.localeCompare(a.data.updated));
}
