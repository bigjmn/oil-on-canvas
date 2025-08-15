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

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: '',
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    // Mock game creation
    const gameId = generateGameId();
    console.log('Creating game for:', values.username, 'with ID:', gameId);

    // In a real app, you'd save this to a database.
    // We'll store it in localStorage for this mock.
    localStorage.setItem('artful-antics-user', JSON.stringify({ username: values.username, isHost: true }));
    
    toast({
      title: 'Game Created!',
      description: `Room code: ${gameId}. Share it with your friends!`,
    });

    router.push(`/games/${gameId}`);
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
                    <Input placeholder="e.g., Salvador Dolly" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="submit" className="bg-accent text-accent-foreground hover:bg-accent/90">Let's Go</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
