'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import type { DialogProps } from '@radix-ui/react-dialog';
import { db } from '@/lib/firebase';
import { doc, getDoc, collection, addDoc } from 'firebase/firestore';
import React from 'react';
import { Loader2 } from 'lucide-react';


const formSchema = z.object({
  username: z.string().min(2, {
    message: 'Username must be at least 2 characters.',
  }).max(20, {
    message: 'Username must not exceed 20 characters.',
  }),
  roomCode: z.string().length(4, {
    message: 'Room code must be exactly 4 characters.',
  }).regex(/^[A-Z0-9]+$/, {
    message: "Room code must be uppercase letters or numbers."
  }),
});

export function JoinGameDialog({ ...props }: DialogProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isJoining, setIsJoining] = React.useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: '',
      roomCode: '',
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsJoining(true);
    const { username, roomCode } = values;
    const gameId = roomCode.toUpperCase();

    try {
      const gameDocRef = doc(db, 'games', gameId);
      const gameDoc = await getDoc(gameDocRef);

      if (!gameDoc.exists()) {
        toast({
          variant: 'destructive',
          title: 'Game not found',
          description: `The room code "${gameId}" does not exist. Please check and try again.`,
        });
        setIsJoining(false);
        return;
      }
      
      const gameData = gameDoc.data();
      if (gameData.phase !== 'lobby') {
         toast({
          variant: 'destructive',
          title: 'Game in progress',
          description: `This game has already started. You can't join now.`,
        });
        setIsJoining(false);
        return;
      }

      const player = { username, score: 0, isHost: false };
      const playersColRef = collection(db, 'games', gameId, 'players');
      const playerDocRef = await addDoc(playersColRef, player);

      localStorage.setItem('artful-antics-user', JSON.stringify({ id: playerDocRef.id, username, isHost: false }));

      toast({
        title: 'Joining Game',
        description: `Welcome, ${values.username}!`,
      });

      router.push(`/games/${gameId}`);

    } catch (error) {
       console.error("Error joining game:", error);
       toast({
        variant: 'destructive',
        title: 'Uh oh! Something went wrong.',
        description: 'There was a problem joining the game. Please try again.',
      });
      setIsJoining(false);
    }
  }

  return (
    <Dialog {...props}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="font-headline">Join an Existing Game</DialogTitle>
          <DialogDescription>
            Enter your name and the 4-character room code to join the fun.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Username</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Frida Kahlolo" {...field} disabled={isJoining}/>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="roomCode"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Room Code</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="ABCD"
                      {...field}
                      onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                      disabled={isJoining}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter className="pt-4">
              <Button type="submit" className="bg-accent text-accent-foreground hover:bg-accent/90" disabled={isJoining}>
                {isJoining && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Join the Gallery
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
