'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { CreateGameDialog } from '@/components/CreateGameDialog';
import { JoinGameDialog } from '@/components/JoinGameDialog';
import { Paintbrush, Users } from 'lucide-react';

export default function Home() {
  const [isCreateDialogOpen, setCreateDialogOpen] = React.useState(false);
  const [isJoinDialogOpen, setJoinDialogOpen] = React.useState(false);
  
  React.useEffect(() => {
    // Clear user data on visiting home page to ensure clean slate for new games
    localStorage.removeItem('artful-antics-user');
  }, [])

  return (
    <>
      <main className="flex min-h-screen w-full flex-col items-center justify-center p-4 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <h1 className="font-headline text-5xl font-bold tracking-tight md:text-7xl lg:text-8xl">
            Artful Antics
          </h1>
          <p className="mt-4 max-w-2xl text-base text-muted-foreground md:text-xl">
            Where legendary art meets your questionable wit. Title timeless masterpieces and vote for the most hilarious creations.
          </p>
          <div className="mt-8 flex flex-col gap-4 sm:flex-row">
            <Button
              size="lg"
              className="bg-accent text-accent-foreground hover:bg-accent/90"
              onClick={() => setCreateDialogOpen(true)}
            >
              <Paintbrush className="mr-2 h-5 w-5" /> Create Game
            </Button>
            <Button size="lg" variant="outline" onClick={() => setJoinDialogOpen(true)}>
              <Users className="mr-2 h-5 w-5" /> Join Game
            </Button>
          </div>
        </div>
      </main>
      <CreateGameDialog open={isCreateDialogOpen} onOpenChange={setCreateDialogOpen} />
      <JoinGameDialog open={isJoinDialogOpen} onOpenChange={setJoinDialogOpen} />
    </>
  );
}
