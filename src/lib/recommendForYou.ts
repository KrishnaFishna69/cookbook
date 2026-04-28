import { spawn } from "node:child_process";
import path from "node:path";

export type RecommendationCandidate = {
  id: string;
  title: string;
  url: string;
  ingredients: string[];
  avgRating: number;
  reviewCount: number;
};

export type RecommendationSample = {
  ingredients: string[];
  weight: number;
};

export type RecommendationResult = {
  id: string;
  title: string;
  url: string;
  score: number;
  avgRating: number;
  reviewCount: number;
  semanticBoost: number;
  reason: string;
};

export async function runRecommendationsML({
  userHighSamples,
  candidates,
  limit,
}: {
  userHighSamples: RecommendationSample[];
  candidates: RecommendationCandidate[];
  limit: number;
}): Promise<{ results: RecommendationResult[]; error?: string }> {
  const script = path.join(process.cwd(), "scripts", "recommend_for_you.py");

  const payload = JSON.stringify({ userHighSamples, candidates, limit });

  return new Promise((resolve) => {
    const py = spawn("python3", [script], { stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";

    py.stdout.on("data", (d) => {
      stdout += d.toString();
    });
    py.stderr.on("data", (d) => {
      stderr += d.toString();
    });
    py.on("error", () => {
      resolve({
        results: [],
        error: "Could not run Python (is python3 installed?)",
      });
    });
    py.on("close", (code) => {
      if (code !== 0) {
        resolve({
          results: [],
          error: stderr.trim() || `ML recommender exited with code ${code}`,
        });
        return;
      }
      try {
        const parsed = JSON.parse(stdout.trim()) as {
          results?: RecommendationResult[];
          error?: string;
        };
        if (parsed.error) {
          resolve({ results: [], error: parsed.error });
          return;
        }
        resolve({ results: parsed.results || [] });
      } catch {
        resolve({ results: [], error: "Invalid response from recommender" });
      }
    });

    py.stdin.write(payload);
    py.stdin.end();
  });
}

