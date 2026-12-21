export interface PartProgress {
  solved: boolean;
  answer: string | null;
  at: string | null;
}

export interface DayProgress {
  day: number;
  slug: string;
  title: string;
  puzzleUrl: string;
  codeUrl: string | null;
  hasFolder: boolean;
  hasSolution: boolean;
  hasInput: boolean;
  stars: number;
  bonusStars: number;
  parts: Record<string, PartProgress>;
}

export interface Progress {
  event: string;
  eventUrl: string;
  repoUrl: string;
  generatedAt: string;
  stars: number;
  maxStars: number;
  solvedDays: number;
  days: DayProgress[];
}
