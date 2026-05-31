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
import { doc, collection, onSnapshot, getDocs, updateDoc, writeBatch, increment, query, where, addDoc, Timestamp } from 'firebase/firestore';

const ttl = () => ({ expiresAt: Timestamp.fromMillis(Date.now() + 2 * 60 * 60 * 1000) });
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';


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


export default function GamePage({ params }: { params: Promise<{ gameId: string }> }) {
  const { gameId } = React.use(params);
  const [game, setGame] = React.useState<Game | null>(null);
  const [players, setPlayers] = React.useState<Player[]>([]);
  const [submissions, setSubmissions] = React.useState<Submission[]>([]);
  const [localPlayer, setLocalPlayer] = React.useState<Player | null>(null);
  const [prevScores, setPrevScores] = React.useState<Record<string, number>>({});
  const [joinUsername, setJoinUsername] = React.useState('');
  const [isJoining, setIsJoining] = React.useState(false);
  const { toast } = useToast();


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


  const handleDirectJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const username = joinUsername.trim();
    if (username.length < 2) return;
    setIsJoining(true);
    try {
      const playersColRef = collection(db, 'games', gameId, 'players');
      const playerDocRef = await addDoc(playersColRef, { username, score: 0, isHost: false });
      const player = { id: playerDocRef.id, username, isHost: false };
      localStorage.setItem('artful-antics-user', JSON.stringify(player));
      setLocalPlayer(player as Player);
    } catch {
      toast({ variant: 'destructive', title: 'Could not join', description: 'Please try again.' });
    } finally {
      setIsJoining(false);
    }
  };

  const buildAssignments = (playerIds: string[], roundPaintings: PaintingType[]) => {
    const assignments: { [playerId: string]: string[] } = {};
    const shuffledIds = shuffle([...playerIds]);
    shuffledIds.forEach((playerId, i) => {
      assignments[playerId] = [
        roundPaintings[i].id,
        roundPaintings[(i + 1) % shuffledIds.length].id,
      ];
    });
    return assignments;
  };

  const handleStartGame = async () => {
    if (!localPlayer?.isHost) return;
    const gameDocRef = doc(db, 'games', gameId);
    const numPlayers = players.length;
    const paintingsForGame = shuffle([...allPaintings]);
    const paintingsForFirstRound = paintingsForGame.slice(0, numPlayers);
    const assignments = buildAssignments(players.map(p => p.id), paintingsForFirstRound);

    await updateDoc(gameDocRef, {
      phase: 'submission',
      round: 1,
      paintingsForRound: paintingsForFirstRound,
      paintingAssignments: assignments,
      allPaintings: paintingsForGame,
      phaseEndTime: Date.now() + 60 * 1000,
      ...ttl(),
    });
  };

  const handleSubmissionsEnd = async () => {
      if (localPlayer?.isHost) {
        const gameDocRef = doc(db, 'games', gameId);
        await updateDoc(gameDocRef, {
          phase: 'voting',
          currentVotingPaintingIndex: 0,
          phaseEndTime: Date.now() + 20 * 1000,
          ...ttl(),
        });
      }
  };
  
  const handleVoteEnd = async () => {
    if (!localPlayer?.isHost) return;

    const currentIndex = game?.currentVotingPaintingIndex ?? 0;
    const gameDocRef = doc(db, 'games', gameId);

    if (currentIndex < (game?.paintingsForRound.length ?? 0) - 1) {
      // Move to next painting
      await updateDoc(gameDocRef, {
        currentVotingPaintingIndex: currentIndex + 1,
        phaseEndTime: Date.now() + 20 * 1000,
        ...ttl(),
      });
    } else {
      // Snapshot scores before calculating so Scoreboard can animate the delta
      setPrevScores(Object.fromEntries(players.map(p => [p.id, p.score])));
      await calculateScores();
      await updateDoc(gameDocRef, { phase: 'scoreboard', ...ttl() });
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
    if (!localPlayer?.isHost) return;
    const nextRound = (game?.round ?? 0) + 1;
    const gameDocRef = doc(db, 'games', gameId);
    if (nextRound > 3) {
      await updateDoc(gameDocRef, { phase: 'game-over', ...ttl() });
    } else {
      const allPaintingsForGame = (game as any).allPaintings as PaintingType[];
      const numPlayers = players.length;
      const startIdx = (nextRound - 1) * numPlayers;
      const paintingsForNextRound = allPaintingsForGame.slice(startIdx, startIdx + numPlayers);
      const assignments = buildAssignments(players.map(p => p.id), paintingsForNextRound);

      await updateDoc(gameDocRef, {
        phase: 'submission',
        round: nextRound,
        paintingsForRound: paintingsForNextRound,
        paintingAssignments: assignments,
        phaseEndTime: Date.now() + 60 * 1000,
        ...ttl(),
      });
    }
  }

  const renderPhase = () => {
    if (!game) {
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
      );
    }

    if (!localPlayer) {
      if (game.phase !== 'lobby') {
        return (
          <Card className="w-full max-w-md mx-auto shadow-xl text-center">
            <CardHeader>
              <CardTitle className="font-headline text-3xl">Game in Progress</CardTitle>
              <CardDescription>This game has already started. Try not being late next time.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" onClick={() => window.location.href = '/'}>Back to Home</Button>
            </CardContent>
          </Card>
        );
      }
      return (
        <Card className="w-full max-w-md mx-auto shadow-xl">
          <CardHeader className="text-center">
            <CardTitle className="font-headline text-3xl">Join Game</CardTitle>
            <CardDescription>Enter your name to join room <strong>{gameId}</strong>.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleDirectJoin} className="flex flex-col gap-4">
              <Input
                placeholder="Your name (e.g. Frida Kahlolo)"
                value={joinUsername}
                onChange={e => setJoinUsername(e.target.value)}
                minLength={2}
                maxLength={20}
                required
                disabled={isJoining}
              />
              <Button type="submit" className="bg-accent text-accent-foreground hover:bg-accent/90" disabled={isJoining || joinUsername.trim().length < 2}>
                {isJoining && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Join the Gallery
              </Button>
            </form>
          </CardContent>
        </Card>
      );
    }

    switch (game.phase) {
      case 'lobby':
        return <Lobby players={players} gameId={gameId} onStartGame={handleStartGame} isHost={localPlayer.isHost} />;
      case 'submission': {
        const assignments = game.paintingAssignments ?? {};
        const myPaintingIds = assignments[localPlayer.id] ?? [];
        const myPaintings = game.paintingsForRound.filter(p => myPaintingIds.includes(p.id));
        return (
          <SubmissionPhase
            round={game.round}
            paintings={myPaintings}
            onSubmissionEnd={handleSubmissionsEnd}
            gameId={gameId}
            playerId={localPlayer.id}
            isHost={localPlayer.isHost}
            phaseEndTime={game.phaseEndTime}
          />
        );
      }
      case 'voting': {
        const votingIndex = game.currentVotingPaintingIndex ?? 0;
        const currentPainting = game.paintingsForRound[votingIndex];
        const submissionsForPainting = submissions.filter(s => s.paintingId === currentPainting.id);
        const myPaintingIds = (game.paintingAssignments ?? {})[localPlayer.id] ?? [];
        const canVote = !myPaintingIds.includes(currentPainting.id);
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
            phaseEndTime={game.phaseEndTime}
            isHost={localPlayer.isHost}
            canVote={canVote}
          />
        );
      }
      case 'scoreboard':
        return <Scoreboard round={game.round} players={players} onNextRound={handleNextRound} isHost={localPlayer.isHost} prevScores={prevScores} />;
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

  const isVoting = game?.phase === 'voting';

  return (
    <main className={isVoting
      ? "flex h-dvh w-full overflow-hidden"
      : "flex min-h-screen w-full items-center justify-center p-4 sm:p-8"
    }>
      <div className={isVoting ? "w-full h-full" : "w-full max-w-5xl mx-auto"}>
        {renderPhase()}
      </div>
    </main>
  );
}
