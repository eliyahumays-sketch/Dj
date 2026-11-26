exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return { statusCode: 405, body: "Method not allowed" };
  const key = process.env.OPENAI_API_KEY;
  if (!key) return { statusCode: 503, body: JSON.stringify({ error: "OPENAI_API_KEY is not configured" }) };
  try {
    const body = JSON.parse(event.body || "{}");
    const question = String(body.question || "").slice(0, 2000);\n    const lesson = body.lesson && typeof body.lesson === "object" ? body.lesson : null;\n    const lessonContext = lesson ? `\\n\\nThe learner is currently on lesson ${lesson.number}: ${String(lesson.title || "").slice(0,120)}. Lesson teaching: ${String(lesson.teaching || "").slice(0,1000)}. Lesson question: ${String(lesson.question || "").slice(0,300)}. Explain answers in relation to this lesson.` : "";
    if (!question.trim()) return { statusCode: 400, body: JSON.stringify({ error: "Question required" }) };
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-5.5",
        instructions: "You are a patient, encouraging professional DJ instructor teaching a complete beginner. Give clear, safe, step-by-step practical guidance for mixing using two decks, EQ, crossfader, pitch, cue, loops and transitions. Keep answers concise and explain unfamiliar terms.",
        input: question + lessonContext,
        max_output_tokens: 500
      })
    });
    const data = await response.json();
    if (!response.ok) return { statusCode: 502, body: JSON.stringify({ error: data.error?.message || "AI provider request failed" }) };
    const answer = (data.output || []).flatMap(x => x.content || []).filter(x => x.type === "output_text").map(x => x.text).join("\n") || "I couldn't generate an answer. Try again.";
    return { statusCode: 200, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answer }) };
  } catch (e) { return { statusCode: 500, body: JSON.stringify({ error: "Teacher service error" }) }; }
};