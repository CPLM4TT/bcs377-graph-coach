const { Router } = require("express");
const { rateLimit } = require("express-rate-limit");
const { createHint } = require("./gemini");
const { exercises, readAttempt } = require("./dijkstra");

const router = Router();

router.use((request, response, next) => {
    response.set("Cache-Control", "no-store");
    if (!request.session.userId) {
        return response.status(401).json({ message: "Sign in to practice." });
    }
    next();
});

function publicStep(exercise, index) {
    const step = exercise.steps[index];
    if (!step) {
        return {
            done: true,
            distances: exercise.finalDistances,
            visited: exercise.vertices.filter((vertex) => exercise.finalDistances[vertex] !== null)
        };
    }

    const { kind, distances, visited, choices, current, neighbors } = step;
    return { kind, distances, visited, choices, current, neighbors,
        index, total: exercise.steps.length };
}

router.get("/graphs", (_request, response) => {
    response.json([...exercises.values()].map(({ id, title }) => ({ id, title })));
});

router.param("graphId", (request, response, next, graphId) => {
    const exercise = exercises.get(graphId);
    if (!exercise) return response.status(404).json({ message: "Graph not found." });
    request.exercise = exercise;
    next();
});

router.get("/graphs/:graphId", (request, response) => {
    const { id, title, vertices, edges, source } = request.exercise;
    response.json({ id, title, vertices, edges, source, step: publicStep(request.exercise, 0) });
});

function readStepAttempt(request, response, next) {
    const { index, answer } = request.body ?? {};
    const step = Number.isSafeInteger(index) && index >= 0 ? request.exercise.steps[index] : null;
    if (!step) return response.status(400).json({ message: "Choose an active step." });

    const attempt = readAttempt(step, answer);
    if (!attempt) return response.status(400).json({ message: "Fill in each answer before submitting." });

    request.step = step;
    request.attempt = attempt;
    next();
}

router.post("/graphs/:graphId/check", readStepAttempt, (request, response) => {
    if (!request.attempt.correct) {
        return response.json({
            correct: false,
            message: request.step.kind === "visit"
                ? "Try again. Compare the tentative distances of the unvisited vertices."
                : "Check the distance you entered for vertex " + request.attempt.mistake.vertex + "."
        });
    }

    return response.json({
        correct: true,
        step: publicStep(request.exercise, request.body.index + 1)
    });
});

const hintLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 12,
    message: { message: "Too many hint requests. Try again in a few minutes." }
});

router.post("/graphs/:graphId/hint", hintLimit, readStepAttempt, async (request, response) => {
    if (request.attempt.correct) {
        return response.status(400).json({ message: "This answer is correct. Select Check answer to continue." });
    }
    return response.json(await createHint(request.step, request.attempt));
});

module.exports = router;