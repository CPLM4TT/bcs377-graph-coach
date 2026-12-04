const defaultModel = "gemini-3.1-flash-lite";

function fallbackHint(step, attempt) {
    if (step.kind === "visit") {
        return "Look only at the unvisited rows. Find the smallest tentative distance. Infinity is larger than any number.";
    }

    const { vertex, weight } = attempt.mistake;
    const currentDistance = step.distances[step.current];
    const oldDistance = step.distances[vertex] ?? "infinity";
    return "For " + vertex + ", compare its current distance (" + oldDistance + ") with " +
        currentDistance + " + " + weight + " through " + step.current + ". Which is smaller?";
}

async function createHint(step, attempt) {
    const fallback = fallbackHint(step, attempt);
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) return { hint: fallback, source: "practice" };

    const model = process.env.GEMINI_MODEL?.trim() || defaultModel;
    const context = {
        kind: step.kind,
        distances: step.distances,
        visited: step.visited,
        current: step.current,
        neighbor: attempt.mistake,
        studentAnswer: attempt.answer,
        teachingPoint: fallback
    };

    try {
        const response = await fetch(
            "https://generativelanguage.googleapis.com/v1beta/models/" +
            encodeURIComponent(model) + ":generateContent",
            {
                method: "POST",
                headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
                signal: AbortSignal.timeout(10000),
                body: JSON.stringify({
                    contents: [{ parts: [{ text:
                                "You tutor Dijkstra's algorithm. Give one or two short sentences that " +
                                "address the student's mistake. Use the supplied teaching point and " +
                                "graph state. Ask the student what to compare next. Do not give the " +
                                "correct vertex or the final numeric answer. Null distances mean " +
                                "infinity. Exercise data: " + JSON.stringify(context)
                        }] }],
                    generationConfig: {
                        maxOutputTokens: 512,
                        responseMimeType: "application/json",
                        responseJsonSchema: {
                            type: "object",
                            properties: { hint: { type: "string" } },
                            required: ["hint"]
                        }
                    }
                })
            }
        );

        if (!response.ok) {
            console.warn("Gemini hint request returned HTTP " + response.status + ".");
            return { hint: fallback, source: "practice" };
        }

        const data = await response.json();
        const parts = data.candidates?.[0]?.content?.parts ?? [];
        const json = parts.filter((part) => !part.thought && typeof part.text === "string")
            .map((part) => part.text).join("");
        const parsed = JSON.parse(json);
        const hint = typeof parsed?.hint === "string" ? parsed.hint.trim() : "";
        if (!hint || hint.length > 450) return { hint: fallback, source: "practice" };

        return { hint, source: "gemini" };
    } catch (error) {
        console.warn("Gemini hint unavailable:", error.name);
        return { hint: fallback, source: "practice" };
    }
}

module.exports = { createHint };