import { Bot } from "grammy";
import {
  addTranslation,
  removeTranslation,
  findTranslationBySource,
  listTranslations,
} from "./db.js";
import { translateText } from "./translate.js";

export function createBot(token: string): Bot {
  const bot = new Bot(token);

  bot.command("start", async (ctx) => {
    await ctx.reply(
      "Welcome! I translate messages between Telegram channels.\n\n" +
        "Use /help to see available commands."
    );
  });

  bot.command("help", async (ctx) => {
    await ctx.reply(
      "Available commands:\n\n" +
        "/add <source_id> <target_id> <language> — Add a translation pair\n" +
        "/remove <source_id> — Remove a translation pair\n" +
        "/list — Show all configured pairs\n\n" +
        "Setup:\n" +
        "1. Add this bot as admin to both source and target channels\n" +
        "2. Get channel IDs (forward a message from the channel to @userinfobot)\n" +
        '3. Run /add with the IDs and target language, e.g.:\n   /add -1001234 -1005678 English\n\n' +
        "The language can be multiple words, e.g.: Brazilian Portuguese\n\n" +
        "/test <language> <text> — Test translation without sending to a channel"
    );
  });

  bot.command("add", async (ctx) => {
    const args = ctx.match?.split(/\s+/);
    if (!args || args.length < 3) {
      await ctx.reply(
        "Usage: /add <source_channel_id> <target_channel_id> <language>\n" +
          "Example: /add -1001234 -1005678 English"
      );
      return;
    }

    const [sourceId, targetId, ...langParts] = args;
    const language = langParts.join(" ");

    addTranslation(sourceId, targetId, language);
    await ctx.reply(
      `Translation added:\n${sourceId} → ${targetId} (${language})`
    );
  });

  bot.command("remove", async (ctx) => {
    const sourceId = ctx.match?.trim();
    if (!sourceId) {
      await ctx.reply("Usage: /remove <source_channel_id>");
      return;
    }

    const removed = removeTranslation(sourceId);
    if (removed) {
      await ctx.reply(`Translation removed for source ${sourceId}.`);
    } else {
      await ctx.reply(`No translation found for source ${sourceId}.`);
    }
  });

  bot.command("list", async (ctx) => {
    const translations = listTranslations();
    if (translations.length === 0) {
      await ctx.reply("No translations configured yet. Use /add to create one.");
      return;
    }

    const lines = translations.map(
      (t) => `• ${t.source_channel_id} → ${t.target_channel_id} (${t.target_language})`
    );
    await ctx.reply("Configured translations:\n\n" + lines.join("\n"));
  });

  bot.command("test", async (ctx) => {
    const args = ctx.match?.trim();
    if (!args) {
      await ctx.reply(
        "Usage: /test <language> <text>\n" +
          "Example: /test English Привет, как дела?"
      );
      return;
    }

    const firstSpace = args.indexOf(" ");
    if (firstSpace === -1) {
      await ctx.reply("Please provide both a language and text to translate.");
      return;
    }

    const language = args.slice(0, firstSpace);
    const text = args.slice(firstSpace + 1);

    try {
      const translated = await translateText(text, language);
      await ctx.reply(`Original: ${text}\n\nTranslated (${language}): ${translated}`);
    } catch (err: any) {
      await ctx.reply(`Translation failed: ${err.message}`);
    }
  });

  bot.on("channel_post", async (ctx, next) => {
    console.log("Received channel_post from:", ctx.channelPost.chat.id, ctx.channelPost.chat.title);
    await next();
  });

  bot.on("message", async (ctx, next) => {
    console.log("Received message from chat:", ctx.chat.id, ctx.chat.type);
    await next();
  });

  bot.on("channel_post:text", async (ctx) => {
    const channelId = ctx.channelPost.chat.id.toString();
    console.log("channel_post:text from", channelId);
    const config = findTranslationBySource(channelId);
    if (!config) {
      console.log("No config found for", channelId);
      return;
    }

    const translated = await translateText(
      ctx.channelPost.text,
      config.target_language
    );
    await ctx.api.sendMessage(config.target_channel_id, translated);
  });

  bot.on("channel_post:caption", async (ctx) => {
    const channelId = ctx.channelPost.chat.id.toString();
    const config = findTranslationBySource(channelId);
    if (!config) return;

    const translatedCaption = await translateText(
      ctx.channelPost.caption!,
      config.target_language
    );

    const post = ctx.channelPost;

    if (post.photo) {
      const photo = post.photo[post.photo.length - 1];
      await ctx.api.sendPhoto(config.target_channel_id, photo.file_id, {
        caption: translatedCaption,
      });
    } else if (post.video) {
      await ctx.api.sendVideo(config.target_channel_id, post.video.file_id, {
        caption: translatedCaption,
      });
    } else if (post.document) {
      await ctx.api.sendDocument(config.target_channel_id, post.document.file_id, {
        caption: translatedCaption,
      });
    } else if (post.animation) {
      await ctx.api.sendAnimation(config.target_channel_id, post.animation.file_id, {
        caption: translatedCaption,
      });
    }
  });

  bot.catch((err) => {
    console.error("Bot error:", err.message);
  });

  return bot;
}
