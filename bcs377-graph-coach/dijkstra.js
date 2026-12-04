const graphs = [
    {
        id: "first-path",
        title: "First path",
        vertices: ["A", "B", "C", "D"],
        edges: [["A", "B", 4], ["A", "C", 2], ["B", "C", 1], ["B", "D", 5], ["C", "D", 9]]
    },
    {
        id: "shortcut",
        title: "The shortcut",
        vertices: ["A", "B", "C", "D", "E"],
        edges: [["A", "B", 8], ["A", "C", 3], ["B", "C", 2], ["B", "D", 3],
            ["C", "E", 12], ["D", "E", 2]]
    },
    {
        id: "detour",
        title: "The detour",
        vertices: ["A", "B", "C", "D", "E"],
        edges: [["A", "B", 2], ["A", "D", 9], ["B", "C", 6], ["B", "D", 3],
            ["C", "D", 1], ["C", "E", 2], ["D", "E", 8]]
    }
];

function buildExercise(graph) {
    const { vertices, edges } = graph;
    const source = vertices[0];
    const distances = Object.fromEntries(vertices.map((vertex) => [vertex, null]));
    distances[source] = 0;
    const visited = [];
    const steps = [];

    while (visited.length < vertices.length) {
        const candidates = vertices.filter((vertex) => !visited.includes(vertex));
        const current = candidates.reduce((best, vertex) =>
            (distances[vertex] ?? Infinity) < (distances[best] ?? Infinity) ? vertex : best);
        if (distances[current] === null) break;

        steps.push({
            kind: "visit", choices: candidates, visited: [...visited],
            distances: { ...distances }, expected: current
        });
        visited.push(current);

        const neighbors = edges
            .filter(([from, to]) => from === current || to === current)
            .map(([from, to, weight]) => ({ vertex: from === current ? to : from, weight }))
            .filter(({ vertex }) => !visited.includes(vertex));

        if (neighbors.length === 0) continue;

        const previous = { ...distances };
        const expected = {};
        for (const { vertex, weight } of neighbors) {
            const viaCurrent = distances[current] + weight;
            distances[vertex] = Math.min(distances[vertex] ?? Infinity, viaCurrent);
            expected[vertex] = distances[vertex];
        }

        steps.push({
            kind: "update", current, neighbors, visited: [...visited],
            distances: previous, expected
        });
    }

    return { ...graph, source, steps, finalDistances: distances };
}

const exercises = new Map(graphs.map((graph) => [graph.id, buildExercise(graph)]));

function readAttempt(step, answer) {
    if (step.kind === "visit") {
        return step.choices.includes(answer) ? { answer, correct: answer === step.expected } : null;
    }

    if (!answer || typeof answer !== "object" || Array.isArray(answer)) return null;

    const inputs = {};
    for (const { vertex } of step.neighbors) {
        const value = answer[vertex];
        if (!Number.isSafeInteger(value) || value < 0 || value > 9999) return null;
        inputs[vertex] = value;
    }

    const mistake = step.neighbors.find(({ vertex }) => inputs[vertex] !== step.expected[vertex]);
    return { answer: inputs, correct: !mistake, mistake };
}

module.exports = { exercises, readAttempt };