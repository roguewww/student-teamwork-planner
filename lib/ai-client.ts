type JsonRecord = Record<string, unknown>;

function extractJsonObject(text: string) {
  const trimmed = text.trim();

  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    return trimmed;
  }

  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");

  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error("The AI response did not contain a valid JSON object.");
  }

  return trimmed.slice(firstBrace, lastBrace + 1);
}

function repairCommonJsonIssues(text: string) {
  return text
    .replace(/,\s*([}\]])/g, "$1")
    .replace(/}\s*{/g, "},{")
    .replace(/\]\s*\[/g, "],[");
}

export async function callAiJson<T extends JsonRecord>(input: {
  system: string;
  user: string;
}) {
  const apiKey = process.env.AI_API_KEY || process.env.OPENAI_API_KEY;
  const model = process.env.AI_MODEL || process.env.OPENAI_MODEL;
  const baseUrl =
    process.env.AI_BASE_URL ||
    process.env.OPENAI_BASE_URL ||
    "https://api.openai.com/v1";
  const maxOutputTokens = Number(process.env.AI_MAX_OUTPUT_TOKENS || "600");
  const temperature = Number(process.env.AI_TEMPERATURE || "0.2");

  if (!apiKey) {
    throw new Error("Missing AI_API_KEY. Add it to your .env.local file.");
  }

  if (!model) {
    throw new Error("Missing AI_MODEL. Add it to your .env.local file.");
  }

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      max_tokens: Number.isFinite(maxOutputTokens) ? maxOutputTokens : 600,
      temperature: Number.isFinite(temperature) ? temperature : 0.2,
      messages: [
        { role: "system", content: input.system },
        { role: "user", content: input.user },
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `AI request failed with ${response.status}: ${errorText}`,
    );
  }

  const data = (await response.json()) as {
    choices?: Array<{
      message?: {
        content?: string | null;
      };
    }>;
  };
  const content = data.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error("The AI response did not include any message content.");
  }

  const extractedJson = extractJsonObject(content);

  try {
    return JSON.parse(extractedJson) as T;
  } catch {
    const repairedJson = repairCommonJsonIssues(extractedJson);
    const parsed = JSON.parse(repairedJson) as T;

    return parsed;
  }
}
