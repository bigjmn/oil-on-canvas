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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import type { Player } from '@/lib/types';
import { Award } from 'lucide-react';

interface ScoreboardProps {
  round: number;
  players: Player[];
  onNextRound: () => void;
  isHost: boolean;
}

export default function Scoreboard({ round, players, onNextRound, isHost }: ScoreboardProps) {
  const sortedPlayers = React.useMemo(() => {
    return [...players].sort((a, b) => b.score - a.score);
  }, [players]);

  return (
    <Card className="w-full max-w-2xl mx-auto shadow-xl">
      <CardHeader className="text-center">
        <CardTitle className="font-headline text-4xl">
          {round < 3 ? `End of Round ${round}` : 'Final Results'}
        </CardTitle>
        <CardDescription>Here are the current standings.</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[80px]">Rank</TableHead>
              <TableHead>Artist</TableHead>
              <TableHead className="text-right">Score</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedPlayers.map((player, index) => (
              <TableRow key={player.id} className={index === 0 ? 'bg-accent/20' : ''}>
                <TableCell className="font-bold text-xl">
                  <div className="flex items-center gap-2">
                    {index + 1}
                    {index === 0 && <Award className="w-5 h-5 text-accent" />}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarFallback>{player.username.substring(0, 2).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <span className="font-medium">{player.username}</span>
                  </div>
                </TableCell>
                <TableCell className="text-right font-bold text-lg">{player.score}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
      <CardFooter>
        {isHost && (
             <Button onClick={onNextRound} size="lg" className="w-full bg-accent text-accent-foreground hover:bg-accent/90">
                {round < 3 ? `Start Round ${round + 1}` : 'Play Again'}
             </Button>
        )}
        {!isHost && (
            <p className="text-center w-full text-muted-foreground">Waiting for the host...</p>
        )}
      </CardFooter>
    </Card>
  );
}
