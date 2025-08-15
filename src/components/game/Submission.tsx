'use client';

import * as React from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { getAISuggestion } from '@/app/actions';
import type { Painting } from '@/lib/types';
import { Wand2, Loader2 } from 'lucide-react';
import { Textarea } from '../ui/textarea';
import { db } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp, writeBatch, doc } from 'firebase/firestore';

interface SubmissionPhaseProps {
  round: number;
  paintings: Painting[];
  onSubmissionEnd: () => void;
  gameId: string;
  playerId: string;
  isHost: boolean;
}

const ROUND_DURATION = 60; // 60 seconds

export default function SubmissionPhase({ round, paintings, onSubmissionEnd, gameId, playerId, isHost }: SubmissionPhaseProps) {
  const [timeLeft, setTimeLeft] = React.useState(ROUND_DURATION);
  const [suggestions, setSuggestions] = React.useState<Record<string, string>>({});
  const [loadingSuggestions, setLoadingSuggestions] = React.useState<Record<string, boolean>>({});
  const [submissions, setSubmissions] = React.useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const { toast } = useToast();

  React.useEffect(() => {
    if (timeLeft <= 0) {
      if (isHost) onSubmissionEnd();
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft, onSubmissionEnd, isHost]);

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

  const handleTitleChange = (paintingId: string, value: string) => {
    setSubmissions(prev => ({ ...prev, [paintingId]: value }));
  };
  
  const handleSubmitAll = async () => {
      setIsSubmitting(true);
      try {
          const batch = writeBatch(db);
          const submissionsColRef = collection(db, 'games', gameId, 'submissions');

          paintings.forEach(painting => {
              const title = submissions[painting.id] || "I got nuthin'"; // Default if empty
              const submissionData = {
                  playerId,
                  paintingId: painting.id,
                  title,
                  round,
                  votes: [],
                  createdAt: serverTimestamp(),
              };
              const newSubDocRef = doc(submissionsColRef);
              batch.set(newSubDocRef, submissionData);
          });
          
          await batch.commit();

          toast({
              title: "Titles Submitted!",
              description: "Your masterpieces of wit have been entered."
          });
          
          // The onSubmissionEnd will be called by the host's timer ending.
          // Players just get a confirmation.
      } catch (error) {
          console.error("Error submitting titles:", error);
          toast({
              variant: "destructive",
              title: "Submission Failed",
              description: "There was an error submitting your titles. Please try again."
          });
          setIsSubmitting(false);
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
                  src={painting.ImageURL}
                  alt={painting.Title}
                  width={400}
                  height={500}
                  className="object-cover w-full h-full transition-transform hover:scale-105"
                  unoptimized
                />
              </div>
              <div className="flex flex-col gap-2">
                <Textarea 
                    placeholder="Enter your hilarious title..." 
                    rows={2} 
                    onChange={(e) => handleTitleChange(painting.id, e.target.value)}
                    value={submissions[painting.id] || ''}
                    disabled={isSubmitting}
                />
                <Button
                  variant="outline"
                  onClick={() => handleGetSuggestion(painting.id, painting.ImageURL)}
                  disabled={loadingSuggestions[painting.id] || isSubmitting}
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
            <Button size="lg" onClick={handleSubmitAll} className="bg-accent text-accent-foreground hover:bg-accent/90" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                Submit All Titles
            </Button>
        </div>
      </CardContent>
    </Card>
  );
}
