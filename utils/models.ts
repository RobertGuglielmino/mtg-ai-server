import { createPrompt } from "./prompt";

export async function callAnthropicAPI(query, context) {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-3-5-sonnet-20241022",
        max_tokens: 1000,
        temperature: 0.1,
        messages: [
          {
            role: "user",
            content: this.createPrompt(context, query),
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`Anthropic API error: ${response.status}`);
    }

    const data = await response.json();
    return data.content[0].text;
  }

  export function getAnthropicMessage(query: string, context: string): Promise<{
    data: Discussion[];
    meta: Meta;
  }> {
    return fetch("https://api.openai.com/v1/models", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.OPENAI_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "gpt-5",
      max_tokens: 1000,
      temperature: 0.1,
      messages: [
        {
          role: "user",
          content: createPrompt(context, query),
        },
      ],
    }),
  });
    // return api.g
  }

export async function callOpenAiAPI(query, context) {
  const response = await fetch("https://api.openai.com/v1/models", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.OPENAI_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "gpt-5",
      max_tokens: 1000,
      temperature: 0.1,
      messages: [
        {
          role: "user",
          content: this.createPrompt(context, query),
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`Anthropic API error: ${response.status}`);
  }

  const data = await response.json();
  return data.content[0].text;
}