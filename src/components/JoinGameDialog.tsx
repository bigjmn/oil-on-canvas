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
  roomCode: z.string().length(4, {
    message: 'Room code must be exactly 4 characters.',
  }).regex(/^[A-Z0-9]+$/, {
    message: "Room code must be uppercase letters or numbers."
  }),
});

export function JoinGameDialog({ ...props }: DialogProps) {
  const router = useRouter();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: '',
      roomCode: '',
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    // Mock game joining
    console.log('Joining game with:', values);

    // In a real app, you'd validate the room code and username against a database.
    // For now, we assume any 4-char code is valid.
    
    localStorage.setItem('artful-antics-user', JSON.stringify({ username: values.username, isHost: false }));

    toast({
      title: 'Joining Game',
      description: `Welcome, ${values.username}!`,
    });

    router.push(`/games/${values.roomCode.toUpperCase()}`);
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
                    <Input placeholder="e.g., Frida Kahlolo" {...field} />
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
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter className="pt-4">
              <Button type="submit" className="bg-accent text-accent-foreground hover:bg-accent/90">Join the Gallery</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
