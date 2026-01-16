import "dotenv/config";
import express from "express";
import cors from "cors";
import { initTRPC } from "@trpc/server";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { z } from "zod";
import { 
  createTweet, 
  getTweets, 
  getTweetById,
  likeTweet, 
  unlikeTweet, 
  createRetweet,
  removeRetweet,
  hasUserRetweeted,
  createReply,
  getReplies,
  incrementViews 
} from "./db.js";

const t = initTRPC.create();

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  getTweets: publicProcedure.query(() => {
    return getTweets();
  }),

  getTweetById: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(({ input }) => {
      return getTweetById(input.id);
    }),

  createTweet: publicProcedure
    .input(
      z.object({
        username: z.string().min(1),
        displayName: z.string().min(1),
        content: z.string().min(1).max(280),
      })
    )
    .mutation(({ input }) => {
      return createTweet(input.username, input.displayName, input.content);
    }),

  likeTweet: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => {
      return likeTweet(input.id);
    }),

  unlikeTweet: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => {
      return unlikeTweet(input.id);
    }),

  // Create a retweet (new entry referencing original)
  createRetweet: publicProcedure
    .input(z.object({ 
      username: z.string().min(1),
      displayName: z.string().min(1),
      originalTweetId: z.number() 
    }))
    .mutation(({ input }) => {
      return createRetweet(input.username, input.displayName, input.originalTweetId);
    }),

  // Remove a retweet
  removeRetweet: publicProcedure
    .input(z.object({ 
      username: z.string().min(1),
      originalTweetId: z.number() 
    }))
    .mutation(({ input }) => {
      return removeRetweet(input.username, input.originalTweetId);
    }),

  // Check if user has retweeted
  hasUserRetweeted: publicProcedure
    .input(z.object({ 
      username: z.string().min(1),
      originalTweetId: z.number() 
    }))
    .query(({ input }) => {
      return hasUserRetweeted(input.username, input.originalTweetId);
    }),

  // Create a reply to a tweet
  createReply: publicProcedure
    .input(z.object({
      username: z.string().min(1),
      displayName: z.string().min(1),
      content: z.string().min(1).max(280),
      parentTweetId: z.number()
    }))
    .mutation(({ input }) => {
      return createReply(input.username, input.displayName, input.content, input.parentTweetId);
    }),

  // Get replies to a specific tweet
  getReplies: publicProcedure
    .input(z.object({ tweetId: z.number() }))
    .query(({ input }) => {
      return getReplies(input.tweetId);
    }),

  incrementViews: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => {
      return incrementViews(input.id);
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
