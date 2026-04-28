import { spawn } from "node:child_process";
import path from "node:path";

export type PantryRecipeInput = {
  id: string;
  title: string;
  url: string;
  ingredients: string[];
  avgRating: number;
  reviewCount: number;
};

export type PantryMatchResult = {
  id: string;
  title: string;
  url: string;
  matchScore: number;
  matchedCount: number;
  totalIngredients: number;
  missingIngredients: string[];
  coverage: number;
  avgRating: number;
  reviewCount: number;
  semanticBoost: number;
  rankScore: number;
};

export async function runPantryMatch(
  ingredients: string[],
  recipes: PantryRecipeInput[]
): Promise<{ results: PantryMatchResult[]; error?: string }> {
  const script = path.join(process.cwd(), "scripts", "match_pantry.py");
  const payload = JSON.stringify({ ingredients, recipes });

  return new Promise((resolve) => {
    const py = spawn("python3", [script], {
      stdio: ["pipe", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    py.stdout.on("data", (d) => {
      stdout += d.toString();
    });
    py.stderr.on("data", (d) => {
      stderr += d.toString();
    });
    py.on("error", () => {
      resolve({ results: [], error: "Could not run Python (is python3 installed?)" });
    });
    py.on("close", (code) => {
      if (code !== 0) {
        resolve({
          results: [],
          error: stderr.trim() || `Pantry matcher exited with code ${code}`,
        });
        return;
      }
      try {
        const parsed = JSON.parse(stdout.trim()) as {
          results?: PantryMatchResult[];
          error?: string;
        };
        if (parsed.error) {
          resolve({ results: [], error: parsed.error });
          return;
        }
        resolve({ results: parsed.results || [] });
      } catch {
        resolve({ results: [], error: "Invalid response from pantry matcher" });
      }
    });
    py.stdin.write(payload);
    py.stdin.end();
  });
}
