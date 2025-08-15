export interface Player {
  id: string;
  username: string;
  score: number;
  isHost: boolean;
}

export interface Painting {
  id: string;
  title: string;
  artist: string;
  year: string;
  imageUrl: string;
  imageHint: string;
}

export interface Submission {
  id: string;
  playerId: string;
  paintingId: string;
  title: string;
}

export type GamePhase = 'lobby' | 'submission' | 'voting' | 'scoreboard' | 'game-over';
