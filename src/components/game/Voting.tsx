'use client';

import * as React from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import type { Painting, Submission, Player } from '@/lib/types';
import { Award, User, Loader2 } from 'lucide-react';
import { db } from '@/lib/firebase';
import { doc, updateDoc, arrayUnion, getDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

interface VotingPhaseProps {
  round: number;
  painting: Painting;
  submissions: Submission[];
  players: Player[];
  onVoteEnd: () => void;
  gameId: string;
  localPlayerId: string;
}

const VOTE_DURATION = 20; // 20 seconds

export default function VotingPhase({ round, painting, submissions, players, onVoteEnd, gameId, localPlayerId }: VotingPhaseProps) {
  const [timeLeft, setTimeLeft] = React.useState(VOTE_DURATION);
  const [showResults, setShowResults] = React.useState(false);
  const [voted, setVoted] = React.useState<string | null>(null);
  const [isVoting, setIsVoting] = React.useState(false);
  const [resultsData, setResultsData] = React.useState<Submission[]>([]);

  const { toast } = useToast();
  
  // Timer effect
  React.useEffect(() => {
    if (timeLeft <= 0) {
      if (!showResults) {
        fetchResultsAndShow();
      }
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft, showResults]);

  // Once results are shown, wait 5 seconds then move to the next vote/scoreboard
  React.useEffect(() => {
      if(showResults) {
          const resultsTimer = setTimeout(onVoteEnd, 5000);
          return () => clearTimeout(resultsTimer);
      }
  }, [showResults, onVoteEnd])


  const fetchResultsAndShow = async () => {
    // Fetch final votes for each submission for this painting
    const updatedSubmissions = await Promise.all(submissions.map(async sub => {
        const subDocRef = doc(db, 'games', gameId, 'submissions', sub.id);
        const subDoc = await getDoc(subDocRef);
        return { id: subDoc.id, ...subDoc.data() } as Submission;
    }));
    setResultsData(updatedSubmissions.sort((a,b) => (b.votes?.length || 0) - (a.votes?.length || 0)));
    setShowResults(true);
  };


  const handleVote = async (submissionId: string, authorPlayerId: string) => {
    if (voted || isVoting) return;
    
    if (authorPlayerId === localPlayerId) {
        toast({
            variant: "destructive",
            title: "No self-voting!",
            description: "You can't vote for your own brilliant title."
        })
        return;
    }

    setIsVoting(true);
    try {
      const submissionDocRef = doc(db, 'games', gameId, 'submissions', submissionId);
      await updateDoc(submissionDocRef, {
        votes: arrayUnion(localPlayerId)
      });
      setVoted(submissionId);
    } catch (error) {
      console.error("Error voting:", error);
      toast({
          variant: "destructive",
          title: "Vote Failed",
          description: "There was an error casting your vote."
      })
    } finally {
        setIsVoting(false);
    }
  };

  const getUsername = (playerId: string) => players.find(p => p.id === playerId)?.username || 'Unknown Artist';

  const displayedSubmissions = showResults ? resultsData : submissions;

  return (
    <div className="grid lg:grid-cols-2 gap-8 items-start">
        <div className="aspect-[3/4] overflow-hidden rounded-lg border-4 border-card shadow-lg sticky top-8 w-full max-w-md mx-auto lg:max-w-none">
            <Image
                src={painting.ImageURL}
                alt={painting.Title}
                width={600}
                height={800}
                className="object-cover w-full h-full"
                unoptimized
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
                    {painting.Title} by {painting.Artist}
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {displayedSubmissions.map((submission) => {
                    const votes = submission.votes?.length || 0;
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
                                        <span>{votes} vote{votes !== 1 ? 's' : ''}</span>
                                    </div>
                                </div>
                            ) : (
                                <Button
                                    onClick={() => handleVote(submission.id, submission.playerId)}
                                    disabled={!!voted || isVoting}
                                    variant={voted === submission.id ? 'default' : 'outline'}
                                    className="w-full h-auto py-3 text-lg text-wrap"
                                >
                                    {isVoting && voted === submission.id && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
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
