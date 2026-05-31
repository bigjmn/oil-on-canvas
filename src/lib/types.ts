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
  votes: string[]; // Array of playerIds who voted for this
}

export interface Game {
    id: string;
    phase: GamePhase;
    round: number;
    paintingsForRound: Painting[];
    paintingAssignments?: { [playerId: string]: string[] }; // playerId → [paintingId, paintingId]
    phaseEndTime?: number; // Unix timestamp (ms) when the current phase ends
    currentVotingPaintingIndex?: number; // Which painting is being voted on (0-indexed)
}


export type GamePhase = 'lobby' | 'submission' | 'voting' | 'scoreboard' | 'game-over';
