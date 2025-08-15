'use client';

import * as React from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { getAISuggestion } from '@/app/actions';
import type { Painting } from '@/lib/types';
import { Wand2, Loader2 } from 'lucide-react';
import { Textarea } from '../ui/textarea';

interface SubmissionPhaseProps {
  round: number;
  paintings: Painting[];
  onSubmissionEnd: () => void;
}

const ROUND_DURATION = 60; // 60 seconds

export default function SubmissionPhase({ round, paintings, onSubmissionEnd }: SubmissionPhaseProps) {
  const [timeLeft, setTimeLeft] = React.useState(ROUND_DURATION);
  const [suggestions, setSuggestions] = React.useState<Record<string, string>>({});
  const [loadingSuggestions, setLoadingSuggestions] = React.useState<Record<string, boolean>>({});

  const { toast } = useToast();

  React.useEffect(() => {
    if (timeLeft <= 0) {
      onSubmissionEnd();
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft, onSubmissionEnd]);

  const handleGetSuggestion = async (paintingId: string, imageUrl: string) => {
    setLoadingSuggestions((prev) => ({ ...prev, [paintingId]: true }));
    try {
      const result = await getAISuggestion(imageUrl);
      if (result) {
        setSuggestions((prev) => ({ ...prev, [paintingId]: result.title }));
        toast({
          title: 'AI Suggestion Ready!',
          description: 'The AI has offered its wisdom. Use it, or prove you\'re funnier.',
        });
      }
    } catch (error) {
       toast({
        variant: 'destructive',
        title: 'Oh no! The AI is having a moment.',
        description: 'Could not get a suggestion. You are on your own!',
      });
    } finally {
        setLoadingSuggestions((prev) => ({ ...prev, [paintingId]: false }));
    }
  };

  return (
    <Card className="w-full mx-auto shadow-xl">
      <CardHeader className="text-center">
        <div className="flex justify-center items-center gap-4">
            <h2 className="font-headline text-3xl">Round {round}</h2>
            <div className="w-24 text-2xl font-bold font-mono bg-primary text-primary-foreground rounded-md py-1 px-2">{timeLeft}s</div>
        </div>
        <Progress value={(timeLeft / ROUND_DURATION) * 100} className="w-full mt-2 h-2" />
        <CardTitle className="font-headline text-3xl sm:text-4xl pt-4">Submit Your Titles</CardTitle>
        <CardDescription>You have two paintings. Give them your best shot!</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid md:grid-cols-2 gap-8">
          {paintings.map((painting) => (
            <div key={painting.id} className="flex flex-col gap-4">
              <div className="aspect-[3/4] overflow-hidden rounded-lg border-4 border-card shadow-lg">
                <Image
                  src={painting.imageUrl}
                  alt={painting.title}
                  width={400}
                  height={500}
                  className="object-cover w-full h-full transition-transform hover:scale-105"
                  data-ai-hint={painting.imageHint}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Textarea placeholder="Enter your hilarious title..." rows={2} />
                <Button
                  variant="outline"
                  onClick={() => handleGetSuggestion(painting.id, painting.imageUrl)}
                  disabled={loadingSuggestions[painting.id]}
                >
                  {loadingSuggestions[painting.id] ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Wand2 className="mr-2 h-4 w-4" />
                  )}
                  Get AI Suggestion
                </Button>
                {suggestions[painting.id] && (
                  <p className="text-sm p-2 bg-muted rounded-md text-center">
                    <span className="font-bold">AI says:</span> "{suggestions[painting.id]}"
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="flex justify-center mt-8">
            <Button size="lg" onClick={onSubmissionEnd} className="bg-accent text-accent-foreground hover:bg-accent/90">Submit All Titles</Button>
        </div>
      </CardContent>
    </Card>
  );
}
