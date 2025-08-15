import type { Painting } from './types';
import paintList from '@/assets/paintlist.json';

// The paintings from the JSON file don't have IDs, so we add them here.
// We also filter out any paintings that might be missing essential data.
export const paintings: Painting[] = paintList
  .map((p, index) => ({
    ...p,
    id: `p${index + 1}`,
  }))
  .filter(p => p.Title && p.Artist && p.ImageURL);
