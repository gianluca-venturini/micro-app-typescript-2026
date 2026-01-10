import "dotenv/config";
import express from "express";
import cors from "cors";
import { initTRPC } from "@trpc/server";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { z } from "zod";
import { saveTweet, getTweets, getTweetById, incrementStat, incrementViews } from "./db.js";

const t = initTRPC.create();

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  createTweet: publicProcedure
    .input(z.object({ 
      username: z.string(), 
      content: z.string(),
      replyToId: z.number().optional()
    }))
    .mutation(({ input }) => {
      return saveTweet(input.username, input.content, input.replyToId);
    }),

  getTweets: publicProcedure.query(() => {
    return getTweets();
  }),

  getTweet: publicProcedure
    .input(z.object({ tweetId: z.number() }))
    .query(({ input }) => {
      return getTweetById(input.tweetId);
    }),

  likeTweet: publicProcedure
    .input(z.object({ tweetId: z.number() }))
    .mutation(({ input }) => {
      return incrementStat(input.tweetId, "likes");
    }),

  retweetTweet: publicProcedure
    .input(z.object({ tweetId: z.number() }))
    .mutation(({ input }) => {
      return incrementStat(input.tweetId, "retweets");
    }),

  trackViews: publicProcedure
    .input(z.object({ tweetIds: z.array(z.number()) }))
    .mutation(({ input }) => {
      incrementViews(input.tweetIds);
      return { success: true };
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
