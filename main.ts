import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';

// Resolve repository root from the script's own location using import.meta.url (never process.cwd())
const __filename = fileURLToPath(import.meta.url);
const repoRoot = dirname(__filename);

// Honor MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR environment variables, defaulting to /bot and /output
const botDir = process.env.MAKEFUN_BOT_DIR || (existsSync(join(repoRoot, 'POSTS.json')) ? repoRoot : '/bot');
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const postsFileName = 'POSTS.json';
const sourcePath = join(botDir, postsFileName);
const destPath = join(outputDir, postsFileName);

function main() {
  try {
    // 1. Check if source POSTS.json exists
    if (!existsSync(sourcePath)) {
      console.error(`Error: ${postsFileName} not found at ${sourcePath}`);
      process.exit(1);
    }

    // 2. Read POSTS.json content
    const rawContent = readFileSync(sourcePath, 'utf8');

    // 3. Parse and validate JSON structure (must have a 'posts' array of strings with 1 to 15 valid status URLs)
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawContent);
    } catch (err: any) {
      console.error(`Error: ${postsFileName} is not valid JSON: ${err.message}`);
      process.exit(1);
    }

    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !('posts' in parsed) ||
      !Array.isArray((parsed as any).posts) ||
      !(parsed as any).posts.every((item: unknown) => typeof item === 'string')
    ) {
      console.error(`Error: ${postsFileName} must contain a JSON object with a 'posts' array of strings.`);
      process.exit(1);
    }

    const posts = (parsed as any).posts as string[];
    if (posts.length < 1 || posts.length > 15) {
      console.error(`Error: ${postsFileName} must contain between 1 and 15 post URLs.`);
      process.exit(1);
    }

    const statusUrlRegex = /^https:\/\/(x\.com|twitter\.com)\/[a-zA-Z0-9_]+\/status\/[0-9]+$/;
    for (const url of posts) {
      if (!statusUrlRegex.test(url)) {
        console.error(`Error: Invalid post URL format: "${url}". Must be an https://x.com/ or https://twitter.com/ status URL with handle and numeric ID.`);
        process.exit(1);
      }
    }

    // 4. Ensure output directory exists (recursively)
    mkdirSync(outputDir, { recursive: true });

    // 5. Copy POSTS.json deterministically to the output directory
    writeFileSync(destPath, rawContent, 'utf8');

    console.log(`Successfully copied ${postsFileName} from ${sourcePath} to ${destPath}`);
  } catch (error: any) {
    console.error(`Unexpected error: ${error.message}`);
    process.exit(1);
  }
}

main();
