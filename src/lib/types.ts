export interface Player {
  id: string;
  username: string;
  score: number;
  isHost: boolean;
}

export interface Painting {
  id: string;
  Title: string;
  Artist: string;
  ImageURL: string;
}

export interface Submission {
  id: string;
  playerId: string;
  paintingId: string;
  title: string;
}

export type GamePhase = 'lobby' | 'submission' | 'voting' | 'scoreboard' | 'game-over';
