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
import { doc, setDoc, collection, addDoc, Timestamp } from 'firebase/firestore';
import { Loader2 } from 'lucide-react';
import React from 'react';

const formSchema = z.object({
  username: z.string().min(2, {
    message: 'Username must be at least 2 characters.',
  }).max(20, {
    message: 'Username must not exceed 20 characters.',
  }),
});

function generateGameId() {
  return Math.random().toString(36).substring(2, 6).toUpperCase();
}

export function CreateGameDialog({ ...props }: DialogProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isCreating, setIsCreating] = React.useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: '',
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsCreating(true);
    const gameId = generateGameId();
    const { username } = values;
    const player = { username, score: 0, isHost: true };

    try {
      // Create game document
      const gameDocRef = doc(db, 'games', gameId);
      await setDoc(gameDocRef, {
        phase: 'lobby',
        round: 0,
        createdAt: new Date(),
        expiresAt: Timestamp.fromMillis(Date.now() + 2 * 60 * 60 * 1000), // 2 hours
      });

      // Add player to subcollection
      const playersColRef = collection(db, 'games', gameId, 'players');
      const playerDocRef = await addDoc(playersColRef, player);

      // Store user info locally
      localStorage.setItem('artful-antics-user', JSON.stringify({ id: playerDocRef.id, username, isHost: true }));
      
      toast({
        title: 'Game Created!',
        description: `Room code: ${gameId}. Share it with your friends!`,
      });

      router.push(`/games/${gameId}`);
    } catch (error) {
      console.error("Error creating game:", error);
      toast({
        variant: 'destructive',
        title: 'Uh oh! Something went wrong.',
        description: 'There was a problem creating your game. Please try again.',
      });
      setIsCreating(false);
    }
  }

  return (
    <Dialog {...props}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="font-headline">Create a New Game</DialogTitle>
          <DialogDescription>
            Enter your artistic alias to get started. You'll be the host.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Username</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Salvador Dolly" {...field} disabled={isCreating} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="submit" className="bg-accent text-accent-foreground hover:bg-accent/90" disabled={isCreating}>
                {isCreating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Let's Go
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
