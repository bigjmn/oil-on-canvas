'use client';

import * as React from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import type { Player } from '@/lib/types';
import { Award } from 'lucide-react';
import WereYouAware from '@/components/game/WereYouAware';

interface ScoreboardProps {
  round: number;
  players: Player[];
  onNextRound: () => void;
  isHost: boolean;
  prevScores: Record<string, number>;
}

const ROW_H = 64;
const COUNT_DURATION = 1500;
const REORDER_DELAY = 1700;
const COUNTDOWN_DELAY = 2700;
const COUNTDOWN_START = 10;

function easeOut(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

export default function Scoreboard({ round, players, onNextRound, isHost, prevScores }: ScoreboardProps) {
  const [displayScores, setDisplayScores] = React.useState<Record<string, number>>(
    () => Object.fromEntries(players.map(p => [p.id, prevScores[p.id] ?? 0]))
  );

  // Start sorted by prev scores; will reorder to new scores after count-up
  const [order, setOrder] = React.useState<string[]>(
    () => [...players].sort((a, b) => (prevScores[b.id] ?? 0) - (prevScores[a.id] ?? 0)).map(p => p.id)
  );
  const [reordering, setReordering] = React.useState(false);
  const [countdown, setCountdown] = React.useState<number | null>(null);
  const hasTriggeredRef = React.useRef(false);

  // Score count-up + schedule reorder + schedule countdown
  React.useEffect(() => {
    const startScores = Object.fromEntries(players.map(p => [p.id, prevScores[p.id] ?? 0]));
    const start = performance.now();
    let rafId: number;

    const frame = (now: number) => {
      const t = Math.min(1, (now - start) / COUNT_DURATION);
      const eased = easeOut(t);
      setDisplayScores(
        Object.fromEntries(players.map(p => [
          p.id,
          Math.round(startScores[p.id] + (p.score - startScores[p.id]) * eased),
        ]))
      );
      if (t < 1) rafId = requestAnimationFrame(frame);
    };
    rafId = requestAnimationFrame(frame);

    const reorderTimer = setTimeout(() => {
      setReordering(true);
      setOrder([...players].sort((a, b) => b.score - a.score).map(p => p.id));
    }, REORDER_DELAY);

    const countdownTimer = setTimeout(() => setCountdown(COUNTDOWN_START), COUNTDOWN_DELAY);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(reorderTimer);
      clearTimeout(countdownTimer);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Countdown tick → auto-trigger
  React.useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) {
      if (!hasTriggeredRef.current && isHost) {
        hasTriggeredRef.current = true;
        onNextRound();
      }
      return;
    }
    const t = setTimeout(() => setCountdown(c => (c ?? 1) - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown, isHost, onNextRound]);

  const handleManualNext = () => {
    if (hasTriggeredRef.current) return;
    hasTriggeredRef.current = true;
    onNextRound();
  };

  return (
    <>
    <Card className="w-full max-w-2xl mx-auto shadow-xl">
      <CardHeader className="text-center">
        <CardTitle className="font-headline text-4xl">
          {round < 3 ? `End of Round ${round}` : 'Final Results'}
        </CardTitle>
        <CardDescription>Here are the current standings.</CardDescription>
      </CardHeader>
      <CardContent>
        {/* Column headers */}
        <div className="grid grid-cols-[64px_1fr_80px] text-sm font-medium text-muted-foreground border-b pb-2">
          <span>Rank</span>
          <span>Artist</span>
          <span className="text-right">Score</span>
        </div>

        {/* Animated rows */}
        <div className="relative" style={{ height: players.length * ROW_H }}>
          {players.map(player => {
            const rank = order.indexOf(player.id);
            return (
              <div
                key={player.id}
                className="absolute w-full grid grid-cols-[64px_1fr_80px] items-center border-b"
                style={{
                  height: ROW_H,
                  transform: `translateY(${rank * ROW_H}px)`,
                  transition: reordering ? 'transform 0.8s cubic-bezier(0.4, 0, 0.2, 1)' : 'none',
                  backgroundColor: rank === 0 ? 'hsl(var(--accent) / 0.15)' : 'transparent',
                }}
              >
                <div className="flex items-center gap-2 font-bold text-xl pl-1">
                  {rank + 1}
                  {rank === 0 && <Award className="w-5 h-5 text-accent" />}
                </div>
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarFallback>{player.username.substring(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <span className="font-medium truncate">{player.username}</span>
                </div>
                <span className="text-right font-bold text-lg tabular-nums pr-1">
                  {displayScores[player.id] ?? player.score}
                </span>
              </div>
            );
          })}
        </div>
      </CardContent>
      <CardFooter>
        {countdown !== null ? (
          <div className="w-full text-center space-y-2">
            <p className="text-muted-foreground">
              {round < 3 ? `Round ${round + 1}` : 'New game'} starts in{' '}
              <span className="font-bold text-primary text-xl tabular-nums">{countdown}s</span>
            </p>
            {isHost && (
              <Button onClick={handleManualNext} size="sm" variant="outline">
                {round < 3 ? `Start Round ${round + 1} now` : 'Play Again now'}
              </Button>
            )}
          </div>
        ) : (
          <>
            {isHost && (
              <Button onClick={handleManualNext} size="lg" className="w-full bg-accent text-accent-foreground hover:bg-accent/90">
                {round < 3 ? `Start Round ${round + 1}` : 'Play Again'}
              </Button>
            )}
            {!isHost && (
              <p className="text-center w-full text-muted-foreground">Waiting for the host...</p>
            )}
          </>
        )}
      </CardFooter>
    </Card>
    <WereYouAware />
    </>
  );
}
