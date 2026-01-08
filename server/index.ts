import "dotenv/config";
import express from "express";
import cors from "cors";
import { initTRPC } from "@trpc/server";
import {
  createExpressMiddleware,
} from "@trpc/server/adapters/express";
import { z } from "zod";
import { generateText } from "ai";
import { google } from "@ai-sdk/google";

const t = initTRPC.create();

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  writePoem: publicProcedure
    .input(z.object({ topic: z.string() }))
    .mutation(async ({ input }) => {
      const { text } = await generateText({
        model: google("gemini-2.0-flash"),
        prompt: `Write a short, creative poem (4-6 lines) about: ${input.topic}. Only respond with the poem itself, no titles or explanations.`,
      });
      return { poem: text };
    }),
  explainTopic: publicProcedure
    .input(
      z.object({
        topic: z.string(),
        persona: z.enum([
          "5yo",
          "teenager",
          "masters",
          "phd",
        ]),
        useThinking: z.boolean(),
      })
    )
    .mutation(async ({ input }) => {
      const personaPrompts = {
        "5yo": "Explain this to a 5-year-old child using very simple words, fun comparisons, and maybe use an example they can relate to from their daily life:",
        "teenager": "Explain this to a teenager using modern language, relatable examples from school or daily life, and make it engaging:",
        "masters": "Explain this to someone with a Master's degree in the subject. Include technical details, theoretical frameworks, and advanced concepts:",
        "phd": "Explain this to a PhD-level expert in the subject. Use highly technical terminology, discuss latest research, theoretical nuances, and complex interdisciplinary connections:",
      };

      const prompt = `${personaPrompts[input.persona]} ${input.topic}`;

      const { text } = await generateText({
        model: google("gemini-2.0-flash", {
          thinkingConfig: input.useThinking
            ? {
                thinkingBehavior: "extended",
              }
            : undefined,
        }),
        prompt,
      });

      return { explanation: text };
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
