'use client';

import * as React from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import type { Painting } from '@/lib/types';
import { Loader2 } from 'lucide-react';
import { Textarea } from '../ui/textarea';
import { db } from '@/lib/firebase';
import { collection, serverTimestamp, writeBatch, doc } from 'firebase/firestore';

interface SubmissionPhaseProps {
  round: number;
  paintings: Painting[];
  onSubmissionEnd: () => void;
  gameId: string;
  playerId: string;
  isHost: boolean;
  phaseEndTime?: number; // Unix timestamp (ms) when submission phase ends
}

const ROUND_DURATION = 90;

export default function SubmissionPhase({ round, paintings, onSubmissionEnd, gameId, playerId, isHost, phaseEndTime }: SubmissionPhaseProps) {
  const [timeLeft, setTimeLeft] = React.useState(ROUND_DURATION);
  const [submissions, setSubmissions] = React.useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const hasEndedRef = React.useRef(false);

  const { toast } = useToast();

  // Sync timer with server-set end time
  React.useEffect(() => {
    if (!phaseEndTime) return;

    const updateTimeLeft = () => {
      const remaining = Math.floor((phaseEndTime - Date.now()) / 1000);
      setTimeLeft(Math.max(0, remaining));

      if (remaining <= 0 && !hasEndedRef.current) {
        hasEndedRef.current = true;
        if (isHost) onSubmissionEnd();
      }
    };

    // Initial calculation
    updateTimeLeft();

    // Update every 200ms for smooth sync
    const timer = setInterval(updateTimeLeft, 200);
    return () => clearInterval(timer);
  }, [phaseEndTime, onSubmissionEnd, isHost]);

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
              description: "Nice, I'm sure you nailed it."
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
        <CardDescription>You gonna name these paintings or what's good?</CardDescription>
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
                    placeholder="Let's name this bad boy..." 
                    rows={2} 
                    onChange={(e) => handleTitleChange(painting.id, e.target.value)}
                    value={submissions[painting.id] || ''}
                    disabled={isSubmitting}
                />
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
