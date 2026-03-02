# Sermão dos Peixes - Educational Fishing Game

## Overview

A browser-based educational fishing game built around "Sermão de Santo António aos Peixes" (Sermon of Saint Anthony to the Fish) by Father António Vieira. Players control a fishing hook to catch fish representing virtues and vices from the sermon, while answering quiz questions to earn bonus points. The game features a 2-minute timer, high score tracking, and maritime-themed visuals.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack Query for server state, React useState for local state
- **Styling**: Tailwind CSS with shadcn/ui component library
- **Build Tool**: Vite with custom plugins for Replit integration
- **Animations**: Framer Motion for UI transitions
- **Canvas**: HTML5 Canvas for game rendering

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript (ESM modules)
- **API Style**: REST endpoints defined in shared/routes.ts
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **Build**: esbuild for server bundling, Vite for client

### Data Storage
- **Database**: PostgreSQL (via DATABASE_URL environment variable)
- **Schema Location**: shared/schema.ts
- **Tables**:
  - `high_scores`: Player names and scores
  - `questions`: Quiz/verse questions with multiple choice options and point values
- **Migrations**: Drizzle Kit with `db:push` command

### API Structure
- `GET /api/highscores` - Retrieve top 10 scores
- `POST /api/highscores` - Submit new score (validated with Zod)
- `GET /api/questions` - Retrieve all quiz questions
- Shared type definitions between client and server via shared/ directory

### Key Design Patterns
- **Monorepo Structure**: client/, server/, shared/ directories
- **Type Safety**: Zod schemas for runtime validation, TypeScript for compile-time
- **Path Aliases**: @/ for client/src, @shared/ for shared/
- **Component Library**: shadcn/ui with New York style variant

## External Dependencies

### Database
- PostgreSQL database (connection via DATABASE_URL environment variable)
- Drizzle ORM for queries and schema management
- connect-pg-simple for session storage (available but not currently used)

### Frontend Libraries
- TanStack Query for data fetching/caching
- Radix UI primitives (via shadcn/ui)
- canvas-confetti for celebration effects
- lucide-react for icons
- Google Fonts: Cinzel (display), Lato (body), Patrick Hand (handwritten)

### Development Tools
- Replit-specific Vite plugins (runtime-error-modal, cartographer, dev-banner)
- esbuild for production server bundling
- TypeScript with strict mode