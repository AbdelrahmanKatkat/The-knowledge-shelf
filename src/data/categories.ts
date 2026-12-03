export const CATEGORIES = [
  { id: 'psychology', label: 'Psychology & Healing', icon: 'head' },
  { id: 'health', label: 'Body & Health', icon: 'heart' },
  { id: 'ai', label: 'Artificial Intelligence', icon: 'chip' },
  { id: 'business', label: 'Business & Analysis', icon: 'briefcase' },
  { id: 'engineering', label: 'Engineering', icon: 'gear' },
  { id: 'mathematics', label: 'Mathematics', icon: 'pi' },
  { id: 'robotics', label: 'Robotics', icon: 'robot' },
  { id: 'investing', label: 'Investing', icon: 'chart' },
  { id: 'philosophy', label: 'Philosophy', icon: 'pillar' },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]['id'];
export const CATEGORY_IDS = CATEGORIES.map((c) => c.id) as [CategoryId, ...CategoryId[]];
export const categoryOf = (id: string) => CATEGORIES.find((c) => c.id === id)!;
