import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const envPath = path.join(root, ".env.local");

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return;
  }

  const content = fs.readFileSync(filePath, "utf8");

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();

    if (!line || line.startsWith("#")) {
      continue;
    }

    const separatorIndex = line.indexOf("=");

    if (separatorIndex === -1) {
      continue;
    }

    const name = line.slice(0, separatorIndex).trim();
    const value = line.slice(separatorIndex + 1).trim();

    if (!(name in process.env)) {
      process.env[name] = value;
    }
  }
}

function maskKey(value) {
  if (!value) {
    return "(missing)";
  }

  return value.length >= 4 ? `***${value.slice(-4)}` : "***";
}

loadEnvFile(envPath);

const apiKey = process.env.ANTHROPIC_API_KEY ?? process.env.MINIMAX_API_KEY ?? "";
const baseUrl = (process.env.ANTHROPIC_BASE_URL ?? "https://api.minimaxi.com/anthropic").replace(/\/$/, "");
const model =
  process.env.ANTHROPIC_MODEL ??
  process.env.MINIMAX_MODEL ??
  process.env.MODEL_NAME ??
  "MiniMax-M2.7";
const anthropicVersion = process.env.ANTHROPIC_VERSION ?? "2023-06-01";

if (!apiKey) {
  throw new Error("Missing ANTHROPIC_API_KEY / MINIMAX_API_KEY in .env.local");
}

const response = await fetch(`${baseUrl}/v1/messages`, {
  method: "POST",
  headers: {
    "content-type": "application/json",
    "x-api-key": apiKey,
    "anthropic-version": anthropicVersion,
  },
  body: JSON.stringify({
    model,
    max_tokens: 120,
    temperature: 0.2,
    system: "You are a connectivity test. Reply in one short sentence and include the token PLAN_OK.",
    messages: [
      {
        role: "user",
        content: "Return one short sentence proving the MiniMax Token Plan request worked.",
      },
    ],
  }),
});

const rawText = await response.text();
let payload = null;

try {
  payload = JSON.parse(rawText);
} catch {
  payload = null;
}

if (!response.ok) {
  console.error("MiniMax Token Plan test failed.");
  console.error(`status=${response.status}`);
  console.error(`baseUrl=${baseUrl}`);
  console.error(`model=${model}`);
  console.error(`keySuffix=${maskKey(apiKey)}`);
  console.error(rawText.slice(0, 1200));
  process.exit(1);
}

const text =
  payload?.content
    ?.filter((block) => block?.type === "text" && typeof block?.text === "string")
    ?.map((block) => block.text.trim())
    ?.filter(Boolean)
    ?.join("\n")
    ?.trim() ?? "";

console.log("MiniMax Token Plan test passed.");
console.log(`baseUrl=${baseUrl}`);
console.log(`model=${model}`);
console.log(`keySuffix=${maskKey(apiKey)}`);
console.log(`responsePreview=${JSON.stringify(text || rawText.slice(0, 160))}`);
