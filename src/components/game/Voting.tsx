'use client';

import * as React from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import type { Painting, Submission, Player } from '@/lib/types';
import { Award, User } from 'lucide-react';

interface VotingPhaseProps {
  round: number;
  painting: Painting;
  submissions: Submission[];
  players: Player[];
  onVoteEnd: () => void;
}

const VOTE_DURATION = 15; // 15 seconds

export default function VotingPhase({ round, painting, submissions, players, onVoteEnd }: VotingPhaseProps) {
  const [timeLeft, setTimeLeft] = React.useState(VOTE_DURATION);
  const [showResults, setShowResults] = React.useState(false);
  const [voted, setVoted] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (timeLeft <= 0) {
      setShowResults(true);
      const resultsTimer = setTimeout(onVoteEnd, 5000); // Show results for 5s
      return () => clearTimeout(resultsTimer);
    }
    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft, onVoteEnd]);

  const handleVote = (submissionId: string) => {
    if (!voted) {
      setVoted(submissionId);
    }
  };

  const getUsername = (playerId: string) => players.find(p => p.id === playerId)?.username || 'Unknown Artist';

  return (
    <div className="grid lg:grid-cols-2 gap-8 items-start">
        <div className="aspect-[3/4] overflow-hidden rounded-lg border-4 border-card shadow-lg sticky top-8 w-full max-w-md mx-auto lg:max-w-none">
            <Image
                src={painting.imageUrl}
                alt={painting.title}
                width={600}
                height={800}
                className="object-cover w-full h-full"
                data-ai-hint={painting.imageHint}
            />
        </div>

        <Card className="w-full mx-auto shadow-xl">
            <CardHeader className="text-center">
                <div className="flex justify-center items-center gap-4">
                    <h2 className="font-headline text-3xl">Voting</h2>
                    {!showResults && <div className="w-24 text-2xl font-bold font-mono bg-primary text-primary-foreground rounded-md py-1 px-2">{timeLeft}s</div>}
                </div>
                {!showResults && <Progress value={(timeLeft / VOTE_DURATION) * 100} className="w-full mt-2 h-2" />}
                <CardTitle className="font-headline text-3xl sm:text-4xl pt-4">
                    {showResults ? "Results" : "Choose the Best Title"}
                </CardTitle>
                 <CardDescription>
                    {painting.title} by {painting.artist}
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {submissions.map((submission) => {
                    const votes = showResults ? Math.floor(Math.random() * 5) : 0;
                    return (
                        <div key={submission.id}>
                            {showResults ? (
                                <div className="p-4 rounded-md border-2 bg-muted flex justify-between items-center">
                                    <div>
                                        <p className="text-lg font-semibold">{submission.title}</p>
                                        <p className="text-sm text-muted-foreground flex items-center gap-1"><User className="w-3 h-3"/> {getUsername(submission.playerId)}</p>
                                    </div>
                                    <div className="flex items-center gap-2 text-lg font-bold text-primary">
                                        <Award className="w-5 h-5" />
                                        <span>{votes} votes</span>
                                    </div>
                                </div>
                            ) : (
                                <Button
                                    onClick={() => handleVote(submission.id)}
                                    disabled={!!voted}
                                    variant={voted === submission.id ? 'default' : 'outline'}
                                    className="w-full h-auto py-3 text-lg text-wrap"
                                >
                                    {submission.title}
                                </Button>
                            )}
                        </div>
                    )
                })}
                {showResults && (
                    <div className="text-center pt-4">
                        <p className="text-muted-foreground animate-pulse">Next painting coming up...</p>
                    </div>
                )}
            </CardContent>
        </Card>
    </div>
  );
}
