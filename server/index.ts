import "dotenv/config";
import express from "express";
import cors from "cors";
import { initTRPC } from "@trpc/server";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { z } from "zod";
import { generateText } from "ai";
import { google } from "@ai-sdk/google";
import { saveArtwork, getArtworks } from "./db.js";

const t = initTRPC.create();

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  generateArt: publicProcedure
    .input(z.object({ prompt: z.string() }))
    .mutation(async ({ input }) => {
      const { text } = await generateText({
        model: google("gemini-2.0-flash"),
        prompt: `You are an ASCII art generator. Create ASCII art based on the following prompt. Use only standard ASCII characters (letters, numbers, symbols, spaces). Make the art detailed and visually appealing. The art should be between 15-30 lines tall and fit within 70 characters wide. Only respond with the ASCII art itself, no explanations, no markdown code blocks, no backticks.

Prompt: ${input.prompt}`,
      });

      return text;
    }),

  saveArtwork: publicProcedure
    .input(
      z.object({
        prompt: z.string(),
        art: z.string(),
        x: z.number(),
        y: z.number(),
      })
    )
    .mutation(({ input }) => {
      return saveArtwork(input.prompt, input.art, input.x, input.y);
    }),

  getArtworks: publicProcedure.query(() => {
    return getArtworks();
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
