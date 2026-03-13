import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function translateText(
  text: string,
  targetLanguage: string
): Promise<string> {
  const response = await openai.chat.completions.create({
    model: "gpt-5-mini-2025-08-07",
    temperature: 0.3,
    messages: [
      {
        role: "system",
        content: `You are a professional translator. Translate the following text into ${targetLanguage}.
Rules:
- Output ONLY the translated text, nothing else
- Preserve all formatting (line breaks, bold, italic, etc.)
- Keep URLs, @mentions, hashtags, and emoji unchanged
- Keep proper nouns (names, brands, places) in their original form
- Match the tone and register of the original text`,
      },
      {
        role: "user",
        content: text,
      },
    ],
  });

  return response.choices[0].message.content ?? text;
}
