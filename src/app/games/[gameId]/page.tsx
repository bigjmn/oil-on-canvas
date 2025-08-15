'use client';

import * as React from 'react';
import type { GamePhase, Player, Painting as PaintingType, Submission } from '@/lib/types';
import Lobby from '@/components/game/Lobby';
import SubmissionPhase from '@/components/game/Submission';
import VotingPhase from '@/components/game/Voting';
import Scoreboard from '@/components/game/Scoreboard';
import { paintings as allPaintings } from '@/lib/paintings';
import { Button } from '@/components/ui/button';

// Mock data and state management for demonstration
const mockPlayers: Player[] = [
  { id: '1', username: 'Van Gogh-ing, Gone', score: 0, isHost: true },
  { id: '2', username: 'Artful Dodger', score: 0, isHost: false },
  { id: '3', username: 'DaVinci-sple', score: 0, isHost: false },
  { id: '4', username: 'Michelange-lol', score: 0, isHost: false },
];

const mockSubmissions: Submission[] = [
    {id: 's1', playerId: '1', paintingId: 'p1', title: 'Smirky McSmirkface'},
    {id: 's2', playerId: '2', paintingId: 'p1', title: 'Her WiFi is out'},
    {id: 's3', playerId: '3', paintingId: 'p2', title: 'My screen saver from 2003'},
    {id: 's4', playerId: '4', paintingId: 'p2', title: 'Psychedelic Swirls'},
]

export default function GamePage({ params }: { params: { gameId: string } }) {
  const [phase, setPhase] = React.useState<GamePhase>('lobby');
  const [players, setPlayers] = React.useState<Player[]>(mockPlayers);
  const [round, setRound] = React.useState(1);
  const [currentVotingPaintingIndex, setCurrentVotingPaintingIndex] = React.useState(0);
  const gameId = React.use(params).gameId;

  // In a real app, this would be determined by the game state from the server
  const paintingsForRound = React.useMemo(() => allPaintings.slice(0, 2), []);
  const paintingsForVoting = React.useMemo(() => allPaintings.slice(0, 2), []);


  const handleStartGame = () => setPhase('submission');
  const handleSubmissionsEnd = () => setPhase('voting');
  const handleNextVote = () => {
    if (currentVotingPaintingIndex < paintingsForVoting.length - 1) {
      setCurrentVotingPaintingIndex(prev => prev + 1);
    } else {
      setPhase('scoreboard');
    }
  };
  
  const handleNextRound = () => {
    if (round < 3) {
      setRound(r => r + 1);
      setPhase('submission');
      setCurrentVotingPaintingIndex(0);
      // Update scores randomly for demo
      setPlayers(players.map(p => ({...p, score: p.score + Math.floor(Math.random() * 500)})))
    } else {
      setPhase('game-over');
    }
  }

  const renderPhase = () => {
    switch (phase) {
      case 'lobby':
        return <Lobby players={players} gameId={gameId} onStartGame={handleStartGame} />;
      case 'submission':
        return (
          <SubmissionPhase
            round={round}
            paintings={paintingsForRound}
            onSubmissionEnd={handleSubmissionsEnd}
          />
        );
      case 'voting':
        const currentPainting = paintingsForVoting[currentVotingPaintingIndex];
        const submissionsForPainting = mockSubmissions.filter(s => s.paintingId === currentPainting.id);
        return (
          <VotingPhase
            key={currentPainting.id}
            round={round}
            painting={currentPainting}
            submissions={submissionsForPainting}
            players={players}
            onVoteEnd={handleNextVote}
          />
        );
      case 'scoreboard':
        return <Scoreboard round={round} players={players} onNextRound={handleNextRound} />;
      case 'game-over':
        const winner = [...players].sort((a,b) => b.score - a.score)[0];
        return (
             <div className="flex flex-col items-center justify-center text-center p-4 sm:p-8 bg-card rounded-xl shadow-2xl">
                <h1 className="font-headline text-4xl sm:text-5xl font-bold">Game Over!</h1>
                <p className="mt-4 text-xl sm:text-2xl">The winner is</p>
                <p className="font-headline text-3xl sm:text-4xl text-primary font-bold my-4">{winner.username}</p>
                <p className="text-lg sm:text-xl">with {winner.score} points!</p>
                <Button onClick={() => setPhase('lobby')} className="mt-8">Play Again</Button>
            </div>
        )
      default:
        return <Lobby players={players} gameId={gameId} onStartGame={handleStartGame} />;
    }
  };

  return (
    <main className="flex min-h-screen w-full items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-5xl mx-auto">
        {renderPhase()}
      </div>
    </main>
  );
}
