import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const setupPath = path.join(root, "gmail_setup.txt");
const envPath = path.join(root, ".env.local");

function sanitizeValue(raw) {
  return raw.trim().replace(/^<+/, "").replace(/>+$/, "").replace(/^["']+/, "").replace(/["']+$/, "").trim();
}

function maskValue(key, value) {
  if (!value) {
    return "(empty)";
  }

  if (key === "GOOGLE_CLIENT_SECRET") {
    return `***${value.slice(-4)}`;
  }

  if (key === "GOOGLE_CLIENT_ID") {
    const at = value.indexOf(".apps.googleusercontent.com");
    return at > 6 ? `${value.slice(0, 6)}...${value.slice(at)}` : `${value.slice(0, 6)}...`;
  }

  if (key.includes("ACCOUNT") || key.includes("RECIPIENT")) {
    const [name, domain] = value.split("@");
    if (!domain) {
      return value;
    }

    return `${name.slice(0, 2)}***@${domain}`;
  }

  return value;
}

function parseSetupFile(content) {
  const parsed = new Map();

  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const separatorIndex = trimmed.indexOf("=");

    if (separatorIndex < 0) {
      continue;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    const rawValue = trimmed.slice(separatorIndex + 1);
    const value = sanitizeValue(rawValue);

    if (key) {
      parsed.set(key, value);
    }
  }

  return parsed;
}

function deriveConfig(parsed) {
  const appPort = sanitizeValue(parsed.get("APP_PORT") || "3000") || "3000";
  const appBaseUrl = sanitizeValue(parsed.get("APP_BASE_URL") || `http://localhost:${appPort}`) || `http://localhost:${appPort}`;
  const redirectUri =
    sanitizeValue(parsed.get("GOOGLE_REDIRECT_URI") || `${appBaseUrl}/api/auth/google/callback`) ||
    `${appBaseUrl}/api/auth/google/callback`;
  const gmailMode = sanitizeValue(parsed.get("GMAIL_MODE") || "draft-first") || "draft-first";
  const testAccount = sanitizeValue(parsed.get("GMAIL_TEST_ACCOUNT") || "");
  const testRecipient = sanitizeValue(parsed.get("TEST_RECIPIENT") || testAccount);

  return {
    GOOGLE_CLIENT_ID: sanitizeValue(parsed.get("GOOGLE_CLIENT_ID") || ""),
    GOOGLE_CLIENT_SECRET: sanitizeValue(parsed.get("GOOGLE_CLIENT_SECRET") || ""),
    GOOGLE_REDIRECT_URI: redirectUri,
    GMAIL_TEST_ACCOUNT: testAccount,
    APP_BASE_URL: appBaseUrl,
    APP_PORT: appPort,
    GMAIL_MODE: gmailMode,
    TEST_RECIPIENT: testRecipient,
  };
}

function upsertEnvFile(filePath, values) {
  const existing = fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : "";
  const lines = existing ? existing.split(/\r?\n/) : [];
  const nextLines = [...lines];

  for (const [key, value] of Object.entries(values)) {
    const serialized = `${key}=${value}`;
    const index = nextLines.findIndex((line) => line.startsWith(`${key}=`));

    if (index >= 0) {
      nextLines[index] = serialized;
    } else {
      if (nextLines.length > 0 && nextLines[nextLines.length - 1].trim() !== "") {
        nextLines.push("");
      }

      nextLines.push(serialized);
    }
  }

  fs.writeFileSync(filePath, `${nextLines.join("\n").replace(/\n+$/, "\n")}`, "utf8");
}

if (!fs.existsSync(setupPath)) {
  console.error("gmail_setup.txt was not found in the project root.");
  process.exit(1);
}

const parsed = parseSetupFile(fs.readFileSync(setupPath, "utf8"));
const config = deriveConfig(parsed);
upsertEnvFile(envPath, config);

console.log("gmail_setup.txt parsed and synced into .env.local");
for (const [key, value] of Object.entries(config)) {
  console.log(`${key}=${maskValue(key, value)}`);
}
