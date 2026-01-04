import { useState } from "react";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";

export default function App() {
  const [greeting, setGreeting] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  async function fetchGreeting() {
    setLoading(true);
    try {
      const result = await trpc.hello.query({ name: name || undefined });
      setGreeting(result.greeting);
    } catch (error) {
      console.error("Failed to fetch greeting:", error);
      setGreeting("Error fetching greeting");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center space-y-6 p-8">
        <h1 className="text-4xl font-bold">tRPC + React + Tailwind</h1>
        <p className="text-muted-foreground">
          A simple skeleton app with tRPC client and server
        </p>

        <div className="flex gap-2 justify-center">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your name"
            className="px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <Button onClick={fetchGreeting} disabled={loading}>
            {loading ? "Loading..." : "Say Hello"}
          </Button>
        </div>

        {greeting && (
          <p className="text-2xl font-semibold text-primary">{greeting}</p>
        )}
      </div>
    </div>
  );
}
