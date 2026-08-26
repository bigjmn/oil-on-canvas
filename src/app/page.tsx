'use client';

import * as React from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { CreateGameDialog } from '@/components/CreateGameDialog';
import { JoinGameDialog } from '@/components/JoinGameDialog';
import { Paintbrush, Users } from 'lucide-react';
import coverArt from '@/assets/oil-on-canvas-cover.png';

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
        <div className="flex w-full min-w-0 flex-col items-center text-center">
          <h1 className="sr-only">Oil on Canvas</h1>
          <Image
            src={coverArt}
            alt="Oil on Canvas — a party game of masterpiece renaming"
            priority
            className="h-auto w-full max-w-sm rounded-lg border border-accent/40 shadow-2xl shadow-black/60 sm:max-w-md lg:max-w-lg"
          />
          <p className="mt-6 max-w-2xl text-base text-muted-foreground md:text-xl">
            The art is dece, but the titles suck - let's come up with new ones. 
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
