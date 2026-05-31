'use client';

import * as React from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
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
  phaseEndTime?: number; // Unix timestamp (ms) when voting phase ends
  isHost: boolean;
  canVote: boolean;
}

const VOTE_DURATION = 20; // 20 seconds
const RESULTS_DURATION = 5; // 5 seconds to show results

export default function VotingPhase({ round, painting, submissions, players, onVoteEnd, gameId, localPlayerId, phaseEndTime, isHost, canVote }: VotingPhaseProps) {
  const [timeLeft, setTimeLeft] = React.useState(VOTE_DURATION);
  const [showResults, setShowResults] = React.useState(false);
  const [voted, setVoted] = React.useState<string | null>(null);
  const [isVoting, setIsVoting] = React.useState(false);
  const [resultsData, setResultsData] = React.useState<Submission[]>([]);
  const hasTriggeredResultsRef = React.useRef(false);
  const hasTriggeredEndRef = React.useRef(false);
  const [resultsShownAt, setResultsShownAt] = React.useState<number | null>(null);

  const { toast } = useToast();

  // Sync timer with server-set end time
  React.useEffect(() => {
    if (!phaseEndTime || showResults) return;

    const updateTimeLeft = () => {
      const remaining = Math.floor((phaseEndTime - Date.now()) / 1000);
      setTimeLeft(Math.max(0, remaining));

      if (remaining <= 0 && !hasTriggeredResultsRef.current) {
        hasTriggeredResultsRef.current = true;
        fetchResultsAndShow();
      }
    };

    // Initial calculation
    updateTimeLeft();

    // Update every 200ms for smooth sync
    const timer = setInterval(updateTimeLeft, 200);
    return () => clearInterval(timer);
  }, [phaseEndTime, showResults]);

  // Once results are shown, wait 5 seconds then move to the next vote/scoreboard
  React.useEffect(() => {
    if (!showResults || !resultsShownAt) return;

    const checkResultsEnd = () => {
      const elapsed = Math.floor((Date.now() - resultsShownAt) / 1000);
      if (elapsed >= RESULTS_DURATION && !hasTriggeredEndRef.current) {
        hasTriggeredEndRef.current = true;
        if (isHost) onVoteEnd();
      }
    };

    // Check every 200ms
    const timer = setInterval(checkResultsEnd, 200);
    return () => clearInterval(timer);
  }, [showResults, resultsShownAt, onVoteEnd, isHost])


  const fetchResultsAndShow = async () => {
    // Fetch final votes for each submission for this painting
    const updatedSubmissions = await Promise.all(submissions.map(async sub => {
        const subDocRef = doc(db, 'games', gameId, 'submissions', sub.id);
        const subDoc = await getDoc(subDocRef);
        return { id: subDoc.id, ...subDoc.data() } as Submission;
    }));
    setResultsData(updatedSubmissions.sort((a,b) => (b.votes?.length || 0) - (a.votes?.length || 0)));
    setShowResults(true);
    setResultsShownAt(Date.now());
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
    <div className="flex flex-col h-full p-3 sm:p-5 gap-2 sm:gap-3">
      {/* Heading */}
      <div className="text-center shrink-0">
        <h2 className="font-headline text-2xl sm:text-3xl font-bold">
          {showResults ? 'Results' : 'Voting'}
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground">{painting.Title} by {painting.Artist}</p>
      </div>

      {/* Timer */}
      {!showResults && (
        <div className="shrink-0 flex flex-col items-center gap-1">
          <div className="text-xl font-bold font-mono bg-primary text-primary-foreground rounded-md py-1 px-3">
            {timeLeft}s
          </div>
          <Progress value={(timeLeft / VOTE_DURATION) * 100} className="w-full h-2" />
        </div>
      )}

      {/* Painting */}
      <div className="relative flex-1 min-h-0 rounded-lg overflow-hidden border-2 border-card shadow-md">
        <Image
          src={painting.ImageURL}
          alt={painting.Title}
          fill
          className="object-contain"
          unoptimized
        />
      </div>

      {/* Options */}
      <div className="shrink-0 flex flex-col gap-2 overflow-y-auto max-h-[38vh]">
        {displayedSubmissions.map((submission) => {
          const votes = submission.votes?.length || 0;
          return (
            <div key={submission.id}>
              {showResults ? (
                <div className="p-3 rounded-md border-2 bg-muted flex justify-between items-center">
                  <div>
                    <p className="text-base font-semibold leading-tight">{submission.title}</p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                      <User className="w-3 h-3" /> {getUsername(submission.playerId)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 text-base font-bold text-primary shrink-0 ml-3">
                    <Award className="w-4 h-4" />
                    <span>{votes} vote{votes !== 1 ? 's' : ''}</span>
                  </div>
                </div>
              ) : canVote ? (
                <Button
                  onClick={() => handleVote(submission.id, submission.playerId)}
                  disabled={!!voted || isVoting}
                  variant={voted === submission.id ? 'default' : 'outline'}
                  className="w-full h-auto py-2.5 text-base text-wrap"
                >
                  {isVoting && voted === submission.id && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {submission.title}
                </Button>
              ) : (
                <div className="p-3 rounded-md border-2 border-dashed bg-muted/50 text-center text-muted-foreground text-sm">
                  {submission.title}
                </div>
              )}
            </div>
          );
        })}
        {!showResults && !canVote && (
          <p className="text-center text-muted-foreground italic text-sm">
            You submitted a title for this one — sit tight while others vote!
          </p>
        )}
        {showResults && (
          <p className="text-center text-muted-foreground animate-pulse text-sm pt-1">
            Next painting coming up...
          </p>
        )}
      </div>
    </div>
  );
}
