# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Development Commands

```bash
npm run dev          # Start dev server on port 9002 (uses turbopack)
npm run build        # Production build
npm run lint         # ESLint
npm run typecheck    # TypeScript type checking
npm run genkit:dev   # Start Genkit AI dev server
npm run genkit:watch # Start Genkit with file watching
```

## Project Overview

**Artful Antics** is a real-time multiplayer party game where players submit funny titles for famous paintings and vote on the best ones. Built with Next.js 15, Firebase Firestore for real-time sync, and Genkit with Google Gemini for AI-powered title suggestions.

## Architecture

### Game State Machine
Games flow through phases: `lobby` → `submission` → `voting` → `scoreboard` → (repeat 3 rounds) → `game-over`

The host (first player to create the game) controls phase transitions. All phase state is stored in Firestore and synced via `onSnapshot` listeners.

### Data Model (Firestore)
```
/games/{gameId}              # Game document (phase, round, paintingsForRound)
/games/{gameId}/players      # Player subcollection (username, score, isHost)
/games/{gameId}/submissions  # Title submissions (playerId, paintingId, title, votes[])
```

### Key Files
- [src/app/games/[gameId]/page.tsx](src/app/games/[gameId]/page.tsx) - Main game logic, phase rendering, Firestore subscriptions
- [src/app/actions.ts](src/app/actions.ts) - Server action for AI title suggestions
- [src/lib/firebase.ts](src/lib/firebase.ts) - Firebase initialization
- [src/lib/types.ts](src/lib/types.ts) - TypeScript interfaces (Player, Game, Submission, Painting)
- [src/lib/paintings.ts](src/lib/paintings.ts) - Painting data loaded from `src/assets/paintlist.json`
- [src/ai/flows/suggest-title.ts](src/ai/flows/suggest-title.ts) - Genkit flow for AI title generation

### Component Structure
- `src/components/ui/` - shadcn/ui primitives (don't modify directly, regenerate with shadcn CLI)
- `src/components/game/` - Game phase components (Lobby, Submission, Voting, Scoreboard)
- `src/components/CreateGameDialog.tsx`, `JoinGameDialog.tsx` - Game entry points

### Player Session
Player identity stored in `localStorage` under key `artful-antics-user`. Contains `{id, username, isHost}`. Cleared when visiting home page.

## Styling

Uses Tailwind CSS with custom theme:
- Font classes: `font-headline` (Playfair Display), `font-body` (PT Sans)
- Primary: burgundy (#800020), Accent: muted gold (#B8860B)
- All components must be mobile-compatible
