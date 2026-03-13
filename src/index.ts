import "dotenv/config";
import { createBot } from "./bot.js";
import { closeDb } from "./db.js";

const { BOT_TOKEN, OPENAI_API_KEY } = process.env;

if (!BOT_TOKEN) {
  console.error("Missing BOT_TOKEN in environment");
  process.exit(1);
}

if (!OPENAI_API_KEY) {
  console.error("Missing OPENAI_API_KEY in environment");
  process.exit(1);
}

const bot = createBot(BOT_TOKEN);

bot.start({
  onStart: () => console.log("Bot is running..."),
});

const shutdown = () => {
  console.log("Shutting down...");
  bot.stop();
  closeDb();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
