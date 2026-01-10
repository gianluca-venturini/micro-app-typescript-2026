# Micro App TypeScript

A minimal TypeScript skeleton app with modern tooling.
The codebase is not specific for any particular use case, it is a general purpose app that can be used as a starting point for any project.
An agent reading code should copy patterns in this codebase and delete code that is not relevant to the project at hand (especially in the frontend).

## Frameworks & Libraries

- **Runtime**: Node.js 24+
- **Package Manager**: pnpm
- **Bundler**: Vite 7
- **Language**: TypeScript 5.9
- **Frontend**: React 19
- **Styling**: Tailwind CSS 4
- **UI Components**: shadcn/ui
- **API Layer**: tRPC 11
- **AI**: Vercel AI SDK + Google Gemini
- **Schema Validation**: Zod 4
- **Server**: Express 5

## Project Structure

```
├── server/
│   └── index.ts        # tRPC server with Express
├── src/
│   ├── components/ui/  # shadcn/ui components
│   ├── lib/
│   │   ├── trpc.ts     # tRPC client
│   │   └── utils.ts    # Utility functions
│   ├── App.tsx         # Main React component
│   ├── main.tsx        # React entry point
│   └── index.css       # Tailwind styles
└── index.html          # HTML entry point
```

## Environment Variables

This app uses the [Vercel AI SDK](https://sdk.vercel.ai/) with Google Gemini. Copy the example env file and add your API key:

```bash
cp .env.example .env
```

Then edit `.env` and replace with your actual key:

```
GOOGLE_GENERATIVE_AI_API_KEY=your_actual_api_key
```

Get an API key from [Google AI Studio](https://aistudio.google.com/apikey).

## How to Run

### Install dependencies

```bash
pnpm install
```

### Development (runs both server and client)

```bash
pnpm dev
```

This starts:
- **Server**: http://localhost:3000 (tRPC API)
- **Client**: http://localhost:5173 (Vite dev server)

### Run server only

```bash
pnpm dev:server
```

### Run client only

```bash
pnpm dev:client
```

### Build for production

```bash
pnpm build
```

### Preview production build

```bash
pnpm preview
```

## Adding shadcn/ui Components

shadcn/ui components are added via CLI and copied into your project (not installed as dependencies). This gives you full control to customize them.

```bash
# Add a single component
pnpm dlx shadcn@latest add button

# Add multiple components
pnpm dlx shadcn@latest add card input dialog

# Browse available components
pnpm dlx shadcn@latest add
```

Components are placed in `src/components/ui/`. See https://ui.shadcn.com/docs/components for the full list.
