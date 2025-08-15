'use client';

import * as React from 'react';
import type { GamePhase, Player, Painting as PaintingType, Submission, Game } from '@/lib/types';
import Lobby from '@/components/game/Lobby';
import SubmissionPhase from '@/components/game/Submission';
import VotingPhase from '@/components/game/Voting';
import Scoreboard from '@/components/game/Scoreboard';
import { paintings as allPaintings } from '@/lib/paintings';
import { Button } from '@/components/ui/button';
import { db } from '@/lib/firebase';
import { doc, collection, onSnapshot, getDocs, updateDoc, writeBatch, increment, query, where } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';


// Helper to shuffle an array
function shuffle(array: any[]) {
  let currentIndex = array.length,  randomIndex;

  // While there remain elements to shuffle.
  while (currentIndex > 0) {
    // Pick a remaining element.
    randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;

    // And swap it with the current element.
    [array[currentIndex], array[randomIndex]] = [
      array[randomIndex], array[currentIndex]];
  }

  return array;
}


export default function GamePage({ params }: { params: { gameId: string } }) {
  const gameId = React.use(params).gameId;
  const [game, setGame] = React.useState<Game | null>(null);
  const [players, setPlayers] = React.useState<Player[]>([]);
  const [submissions, setSubmissions] = React.useState<Submission[]>([]);
  const [localPlayer, setLocalPlayer] = React.useState<Player | null>(null);
  const [currentVotingPaintingIndex, setCurrentVotingPaintingIndex] = React.useState(0);


  React.useEffect(() => {
    const user = localStorage.getItem('artful-antics-user');
    if (user) {
      setLocalPlayer(JSON.parse(user));
    }
  }, []);

  // Subscribe to game state
  React.useEffect(() => {
    const gameDocRef = doc(db, 'games', gameId);
    const unsub = onSnapshot(gameDocRef, (doc) => {
      if (doc.exists()) {
        setGame({ id: doc.id, ...doc.data() } as Game);
      } else {
        console.error("Game not found!");
        // Handle game not found, maybe redirect
      }
    });
    return () => unsub();
  }, [gameId]);

  // Subscribe to players
  React.useEffect(() => {
    const playersColRef = collection(db, 'games', gameId, 'players');
    const unsub = onSnapshot(playersColRef, (snapshot) => {
      const playersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Player));
      setPlayers(playersData);
    });
    return () => unsub();
  }, [gameId]);
  
    // Subscribe to submissions for the current round
  React.useEffect(() => {
    if (!game || game.phase !== 'voting') return;

    const submissionsColRef = collection(db, 'games', gameId, 'submissions');
    const q = query(submissionsColRef, where("round", "==", game.round));

    const unsub = onSnapshot(q, (snapshot) => {
      const submissionsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Submission));
      setSubmissions(submissionsData);
    });

    return () => unsub();
  }, [gameId, game]);


  const handleStartGame = async () => {
    if (localPlayer?.isHost) {
      const gameDocRef = doc(db, 'games', gameId);
      const paintingsForGame = shuffle([...allPaintings]);
      const paintingsForFirstRound = paintingsForGame.slice(0, 2);

      await updateDoc(gameDocRef, {
        phase: 'submission',
        round: 1,
        paintingsForRound: paintingsForFirstRound,
        allPaintings: paintingsForGame, // Store the shuffled list
      });
    }
  };

  const handleSubmissionsEnd = async () => {
      if (localPlayer?.isHost) {
        const gameDocRef = doc(db, 'games', gameId);
        await updateDoc(gameDocRef, { phase: 'voting' });
        setCurrentVotingPaintingIndex(0);
      }
  };
  
  const handleVoteEnd = async () => {
     if (currentVotingPaintingIndex < (game?.paintingsForRound.length ?? 0) - 1) {
      setCurrentVotingPaintingIndex(prev => prev + 1);
    } else {
       if (localPlayer?.isHost) {
         await calculateScores();
         const gameDocRef = doc(db, 'games', gameId);
         await updateDoc(gameDocRef, { phase: 'scoreboard' });
       }
    }
  };
  
  const calculateScores = async () => {
    const submissionsColRef = collection(db, 'games', gameId, 'submissions');
    const q = query(submissionsColRef, where("round", "==", game?.round));
    const submissionsSnapshot = await getDocs(q);
    const submissionsData = submissionsSnapshot.docs.map(doc => doc.data() as Submission);

    const batch = writeBatch(db);
    const scoreUpdates: { [playerId: string]: number } = {};

    submissionsData.forEach(sub => {
      const score = (sub.votes?.length || 0) * 500;
      if (score > 0) {
        scoreUpdates[sub.playerId] = (scoreUpdates[sub.playerId] || 0) + score;
      }
    });

    for (const playerId in scoreUpdates) {
      const playerDocRef = doc(db, 'games', gameId, 'players', playerId);
      batch.update(playerDocRef, { score: increment(scoreUpdates[playerId]) });
    }
    
    await batch.commit();
  };


  const handleNextRound = async () => {
    if (localPlayer?.isHost) {
        const nextRound = (game?.round ?? 0) + 1;
        if (nextRound > 3) { // Assuming 3 rounds
            const gameDocRef = doc(db, 'games', gameId);
            await updateDoc(gameDocRef, { phase: 'game-over' });
        } else {
            const gameDocRef = doc(db, 'games', gameId);
            const allPaintingsForGame = (game as any).allPaintings;
            const paintingsForNextRound = allPaintingsForGame.slice(nextRound * 2 - 2, nextRound * 2);

            await updateDoc(gameDocRef, {
                phase: 'submission',
                round: nextRound,
                paintingsForRound: paintingsForNextRound,
            });
            setCurrentVotingPaintingIndex(0);
        }
    }
  }

  const renderPhase = () => {
    if (!game || !localPlayer) {
      return (
         <div className="flex flex-col items-center justify-center text-center p-8">
            <Skeleton className="h-12 w-48 mb-4" />
            <Skeleton className="h-8 w-64 mb-8" />
            <div className="w-full max-w-2xl space-y-4">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-40 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
        </div>
      )
    }

    switch (game.phase) {
      case 'lobby':
        return <Lobby players={players} gameId={gameId} onStartGame={handleStartGame} isHost={localPlayer.isHost} />;
      case 'submission':
        return (
          <SubmissionPhase
            round={game.round}
            paintings={game.paintingsForRound}
            onSubmissionEnd={handleSubmissionsEnd}
            gameId={gameId}
            playerId={localPlayer.id}
            isHost={localPlayer.isHost}
          />
        );
      case 'voting':
        const currentPainting = game.paintingsForRound[currentVotingPaintingIndex];
        const submissionsForPainting = submissions.filter(s => s.paintingId === currentPainting.id);
        return (
          <VotingPhase
            key={currentPainting.id}
            round={game.round}
            painting={currentPainting}
            submissions={submissionsForPainting}
            players={players}
            onVoteEnd={handleVoteEnd}
            gameId={gameId}
            localPlayerId={localPlayer.id}
          />
        );
      case 'scoreboard':
        return <Scoreboard round={game.round} players={players} onNextRound={handleNextRound} isHost={localPlayer.isHost} />;
      case 'game-over':
        const winner = [...players].sort((a,b) => b.score - a.score)[0];
        return (
             <div className="flex flex-col items-center justify-center text-center p-4 sm:p-8 bg-card rounded-xl shadow-2xl">
                <h1 className="font-headline text-4xl sm:text-5xl font-bold">Game Over!</h1>
                <p className="mt-4 text-xl sm:text-2xl">The winner is</p>
                <p className="font-headline text-3xl sm:text-4xl text-primary font-bold my-4">{winner?.username ?? 'The Ghost of Art Past'}</p>
                <p className="text-lg sm:text-xl">with {winner?.score ?? 0} points!</p>
                {localPlayer.isHost && <Button onClick={handleNextRound} className="mt-8">Play Again</Button>}
            </div>
        )
      default:
        return <Lobby players={players} gameId={gameId} onStartGame={handleStartGame} isHost={localPlayer.isHost} />;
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
