import "dotenv/config";
import express from "express";
import cors from "cors";
import { initTRPC } from "@trpc/server";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { z } from "zod";
import { generateText } from "ai";
import { google } from "@ai-sdk/google";

const t = initTRPC.create();

const publicProcedure = t.procedure;
const router = t.router;

// Game action schema
const GameActionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("attack"), moveName: z.string() }),
  z.object({ type: z.literal("defend") }),
  z.object({ type: z.literal("use_item"), itemName: z.string() }),
  z.object({ type: z.literal("flee") }),
  z.object({ type: z.literal("talk") }),
  z.object({ type: z.literal("unknown"), originalInput: z.string() }),
]);

const appRouter = router({
  // Parse natural language into game action using AI
  parseAction: publicProcedure
    .input(z.object({ 
      userInput: z.string(),
      availableMoves: z.array(z.string()),
      availableItems: z.array(z.string()),
    }))
    .mutation(async ({ input }) => {
      const { userInput, availableMoves, availableItems } = input;
      
      const prompt = `You are a game action parser for a Pokémon-style battle game. 
Your job is to interpret the player's natural language input and convert it to a specific game action.

Available moves: ${availableMoves.join(", ")}
Available items: ${availableItems.join(", ")}

The player said: "${userInput}"

Respond with ONLY a JSON object in one of these formats:
- {"type": "attack", "moveName": "<exact move name from available moves>"}
- {"type": "defend"}
- {"type": "use_item", "itemName": "<exact item name from available items>"}
- {"type": "flee"}
- {"type": "talk"}
- {"type": "unknown", "originalInput": "${userInput}"}

Guidelines:
- If the player wants to attack or use a move, match it to the closest available move
- "tackle", "hit", "attack", "strike" without specifics should use the first normal-type or basic move
- "heal", "potion", "medicine" should use_item with a healing item
- "run", "escape", "flee", "get out" means flee
- "talk", "speak", "communicate", "hey" means talk
- "defend", "block", "brace", "guard" means defend
- If you can't understand or it doesn't match any action, return unknown

Respond with ONLY the JSON, no explanation.`;

      try {
        const result = await generateText({
          model: google("gemini-2.0-flash"),
          prompt,
        });

        // Parse the AI response
        const cleanedResponse = result.text.trim().replace(/```json\n?|\n?```/g, "");
        const parsed = JSON.parse(cleanedResponse);
        
        // Validate with zod
        return GameActionSchema.parse(parsed);
      } catch (error) {
        console.error("Failed to parse action:", error);
        return { type: "unknown" as const, originalInput: userInput };
      }
    }),

  // Generate enemy response/flavor text
  generateBattleNarration: publicProcedure
    .input(z.object({
      playerCreatureName: z.string(),
      enemyCreatureName: z.string(),
      lastAction: z.string(),
      battleContext: z.string(),
    }))
    .mutation(async ({ input }) => {
      const { playerCreatureName, enemyCreatureName, lastAction, battleContext } = input;
      
      try {
        const result = await generateText({
          model: google("gemini-2.0-flash"),
          prompt: `You are narrating a Pokémon-style battle. Write a SHORT (max 15 words) dramatic or funny comment about this battle moment.

Player's creature: ${playerCreatureName}
Enemy creature: ${enemyCreatureName}
Last action: ${lastAction}
Context: ${battleContext}

Respond with ONLY the narration text, nothing else. Be creative, dramatic, or humorous.`,
        });
        
        return result.text.trim();
      } catch {
        return "";
      }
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
  console.log(`🎮 Game server running on http://localhost:${PORT}`);
});
