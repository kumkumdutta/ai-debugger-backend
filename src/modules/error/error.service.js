function parseAIResponse(content) {
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("AI service returned an empty response");
  }

  try {
    return JSON.parse(content);
  } catch {
    const start = content.indexOf("{");
    const end = content.lastIndexOf("}");

    if (start === -1 || end === -1 || end <= start) {
      throw new Error("AI service returned non-JSON output");
    }

    const jsonSlice = content.slice(start, end + 1);

    try {
      return JSON.parse(jsonSlice);
    } catch {
      throw new Error("AI service returned malformed JSON output");
    }
  }
}

export async function analyzeWithAI(error, context) {
  const prompt = `
You are a senior backend engineer.

STRICT RULES:
- Return ONLY valid JSON
- No explanation
- All fields required

Analyze this error:
${error}

Context:
${context}

Format:
{
  "summary": "string",
  "root_cause": "string",
  "possible_fixes": ["string"],
  "severity": "low | medium | high",
  "confidence": number (0-100)
}
`;

  try {
    const response = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama3",
        prompt,
        stream: false,
      }),
    });

    const data = await response.json();
    const raw = data.response;

    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("No JSON");

    return JSON.parse(match[0]);

  } catch (err) {
    console.error("AI Error:", err);

    return {
      summary: "Could not analyze error",
      root_cause: "AI failed",
      possible_fixes: ["Retry", "Check logs manually"],
      severity: "low",
      confidence: 40,
    };
  }
}