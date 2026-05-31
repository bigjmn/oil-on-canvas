'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { Player } from '@/lib/types';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Crown, Share2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import WereYouAware from '@/components/game/WereYouAware';

interface LobbyProps {
  players: Player[];
  gameId: string;
  onStartGame: () => void;
  isHost: boolean;
}

export default function Lobby({ players, gameId, onStartGame, isHost }: LobbyProps) {
  const { toast } = useToast();

  const handleShare = () => {
    navigator.clipboard.writeText(gameId);
    toast({
      title: 'Copied to clipboard!',
      description: `Room code ${gameId} is ready to be shared.`,
    });
  };

  return (
    <>
    <Card className="w-full max-w-2xl mx-auto shadow-xl">
      <CardHeader className="text-center">
        <CardTitle className="font-headline text-3xl sm:text-4xl">Game Lobby</CardTitle>
        <CardDescription>
          Waiting for the host to start the game.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center justify-center gap-2 sm:gap-4 p-4 rounded-lg bg-muted">
          <p className="text-muted-foreground text-sm sm:text-base">Room Code:</p>
          <p className="text-2xl sm:text-3xl font-bold tracking-widest font-mono text-primary">{gameId}</p>
          <Button variant="ghost" size="icon" onClick={handleShare}>
            <Share2 className="h-5 w-5" />
          </Button>
        </div>
        <div>
          <h3 className="text-lg font-bold text-center mb-4">Lovers of Fine Art ({players.length})</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-4">
            {players.map((player) => (
              <div key={player.id} className="flex flex-col items-center gap-2 p-3 rounded-md bg-background">
                <Avatar>
                  <AvatarFallback>{player.username.substring(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="flex items-center gap-1">
                  <span className="font-medium text-center truncate text-sm">{player.username}</span>
                  {player.isHost && <Crown className="h-4 w-4 text-accent flex-shrink-0" />}
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
      <CardFooter>
        {isHost && (
          <Button onClick={onStartGame} size="lg" className="w-full bg-accent text-accent-foreground hover:bg-accent/90" disabled={players.length < 2}>
            {players.length < 2 ? 'Waiting for more players...' : 'Start Game'}
          </Button>
        )}
        {!isHost && (
          <p className="text-center w-full text-muted-foreground">The host will start the game soon...</p>
        )}
      </CardFooter>
    </Card>
    <WereYouAware />
    </>
  );
}
