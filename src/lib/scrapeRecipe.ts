import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";

const execFileAsync = promisify(execFile);

export type ScrapedRecipeInfo = {
  title?: string | null;
  author?: string | null;
  cookTime?: string | null;
  ingredients?: string[];
  source?: string | null;
  isRecipe?: boolean;
  isSafe?: boolean;
  flags?: string[];
};

export async function scrapeRecipeUrl(url: string): Promise<ScrapedRecipeInfo | null> {
  const scriptPath = path.join(process.cwd(), "scripts", "scrape_recipe.py");

  try {
    const { stdout } = await execFileAsync("python3", [scriptPath, url], {
      timeout: 15000,
      maxBuffer: 1024 * 1024,
    });
    const parsed = JSON.parse(stdout.trim()) as ScrapedRecipeInfo & { error?: string };
    if (parsed.error) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
