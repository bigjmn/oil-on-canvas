'use client';

import * as React from 'react';
import { funfacts } from '@/assets/funfacts';

const CYCLE_MS = 7000; // 500ms slide in + 6000ms visible + 500ms slide out

// Module-level — persists across mounts so the index carries over between screens
let sharedIndex = Math.floor(Math.random() * funfacts.length);

export default function WereYouAware() {
  const [index, setIndex] = React.useState(() => sharedIndex);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setIndex(i => {
        const next = (i + 1) % funfacts.length;
        sharedIndex = next;
        return next;
      });
    }, CYCLE_MS);
    return () => clearTimeout(timer);
  }, [index]);

  return (
    <div className="w-full max-w-2xl mx-auto mt-6">
      <p className="text-center text-sm font-headline text-muted-foreground mb-2">
        Were You <span className="text-primary font-bold uppercase tracking-wide">AWARE?</span>
      </p>
      <div className="overflow-hidden rounded-lg border border-border bg-muted/40 px-5 py-3 min-h-[52px] flex items-center justify-center">
        <p
          key={index}
          className="text-center text-sm italic text-foreground/80"
          style={{ animation: `fact-slide ${CYCLE_MS}ms ease-in-out 1 both` }}
        >
          {funfacts[index]}
        </p>
      </div>
    </div>
  );
}
