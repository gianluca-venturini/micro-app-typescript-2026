import "dotenv/config";
import express from "express";
import cors from "cors";
import { initTRPC } from "@trpc/server";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { z } from "zod";
import { streamText } from "ai";
import { google } from "@ai-sdk/google";
import { savePoem, getPoems } from "./db.js";

const t = initTRPC.create();

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  writePoem: publicProcedure
    .input(z.object({ topic: z.string() }))
    .mutation(async function* ({ input }) {
      const result = streamText({
        model: google("gemini-2.0-flash"),
        prompt: `Write a short, creative poem (4-6 lines) about: ${input.topic}. Only respond with the poem itself, no titles or explanations.`,
      });

      for await (const chunk of result.textStream) {
        yield chunk;
      }
    }),

  savePoem: publicProcedure
    .input(z.object({ topic: z.string(), poem: z.string() }))
    .mutation(({ input }) => {
      return savePoem(input.topic, input.poem);
    }),

  getPoems: publicProcedure.query(() => {
    return getPoems();
  }),
});

export type AppRouter = typeof appRouter;

const app = express();

app.use(cors());

app.use(
  "/trpc",
  createExpressMiddleware({
    router: appRouter,
  })
);

const PORT = 3000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
