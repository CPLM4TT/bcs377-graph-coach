const graphSelect = document.querySelector("#graph");
const restart = document.querySelector("#restart");
const form = document.querySelector("#answer-form");
const fields = document.querySelector("#answers");
const checkButton = document.querySelector("#check-answer");
const hintButton = document.querySelector("#get-hint");
const hintMessage = document.querySelector("#hint-message");
const heading = document.querySelector("#step-heading");
const instructions = document.querySelector("#step-instructions");
const feedback = document.querySelector("#practice-feedback");
const edgeRows = document.querySelector("#edges");
const distanceRows = document.querySelector("#distances");

let graph;
let step;
let busy = false;
let lastIncorrect = null;

async function api(suffix, body) {
    const options = body === undefined ? {} : {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
    };
    const response = await fetch("/api/practice" + suffix, options);
    if (response.status === 401) {
        window.location.replace("/login.html");
        throw new Error("Sign in to continue.");
    }

    const data = await response.json();
    if (!response.ok) throw new Error(data.message);
    return data;
}

function fillTable(table, rows) {
    const elements = rows.map((values) => {
        const row = document.createElement("tr");
        for (const value of values) row.insertCell().textContent = value;
        return row;
    });
    table.replaceChildren(...elements);
}

function addField(vertex, weight) {
    const row = document.createElement("div");
    row.className = "answer-row";
    const input = document.createElement("input");
    const label = document.createElement("label");
    input.id = "answer-" + vertex;
    label.htmlFor = input.id;
    input.required = true;

    if (weight === undefined) {
        input.type = "radio";
        input.name = "vertex";
        input.value = vertex;
        label.textContent = vertex;
        row.append(input, label);
    } else {
        input.type = "number";
        input.name = vertex;
        input.min = 0;
        input.max = 9999;
        label.textContent = vertex + " (edge weight " + weight + ")";
        row.append(label, input);
    }
    fields.append(row);
}

function renderStep(nextStep, moveFocus = false) {
    step = nextStep;
    fields.replaceChildren();
    fillTable(distanceRows, graph.vertices.map((vertex) => [
        vertex, step.distances[vertex] ?? "∞", step.visited.includes(vertex) ? "Visited" : "Unvisited"
    ]));
    form.hidden = Boolean(step.done);

    if (step.done) {
        heading.textContent = "Exercise complete";
        instructions.textContent = "The table shows the shortest distances from " + graph.source + ".";
    } else {
        heading.textContent = "Step " + (step.index + 1) + " of " + step.total;
        const legend = document.createElement("legend");
        fields.append(legend);

        if (step.kind === "visit") {
            legend.textContent = "Choose the next vertex";
            instructions.textContent = "Pick the unvisited vertex with the smallest tentative distance.";
            for (const vertex of step.choices) addField(vertex);
        } else {
            legend.textContent = "Update distances through " + step.current;
            instructions.textContent = "For each neighbor, enter the smaller of its current distance and the distance through " + step.current + ".";
            for (const neighbor of step.neighbors) addField(neighbor.vertex, neighbor.weight);
        }
    }
    if (moveFocus) heading.focus();
}

function setBusy(value) {
    busy = value;
    graphSelect.disabled = value || graphSelect.options.length === 0;
    restart.disabled = value || !graphSelect.value;
    checkButton.disabled = value;
    hintButton.disabled = value || lastIncorrect === null;
    fields.disabled = value;
}

async function loadGraph() {
    graph = undefined;
    clearHint();
    form.hidden = true;
    setBusy(true);
    feedback.textContent = "";
    heading.textContent = "Loading exercise";
    instructions.textContent = "";
    document.querySelector("#graph-source").textContent = "";
    fillTable(edgeRows, []);
    fillTable(distanceRows, []);

    try {
        graph = await api("/graphs/" + graphSelect.value);
        document.querySelector("#graph-source").textContent = "Start at vertex " + graph.source + ".";
        fillTable(edgeRows, graph.edges.map(([from, to, weight]) => [from + " – " + to, weight]));
        renderStep(graph.step);
    } catch (error) {
        heading.textContent = "Exercise unavailable";
        feedback.textContent = error.message;
    } finally {
        setBusy(false);
    }
}

function collectAnswer() {
    const values = new FormData(form);
    return step.kind === "visit" ? values.get("vertex") :
        Object.fromEntries(step.neighbors.map(({ vertex }) => [vertex, Number(values.get(vertex))]));
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (busy) return;
    const answer = collectAnswer();
    clearHint();
    setBusy(true);
    feedback.textContent = "";

    try {
        const result = await api("/graphs/" + graph.id + "/check", { index: step.index, answer });
        if (result.correct) {
            renderStep(result.step, true);
        } else {
            lastIncorrect = answer;
            feedback.textContent = result.message;
        }
    } catch (error) {
        feedback.textContent = error.message;
    } finally {
        setBusy(false);
    }
});

function clearHint() {
    lastIncorrect = null;
    hintButton.disabled = true;
    hintMessage.textContent = "";
}

fields.addEventListener("input", clearHint);

hintButton.addEventListener("click", async () => {
    if (busy || lastIncorrect === null) return;
    setBusy(true);
    hintMessage.textContent = "Getting a hint…";

    try {
        const result = await api("/graphs/" + graph.id + "/hint", {
            index: step.index, answer: lastIncorrect
        });
        const label = result.source === "gemini" ? "Gemini hint" : "Practice hint";
        hintMessage.textContent = label + ": " + result.hint;
    } catch (error) {
        hintMessage.textContent = error.message;
    } finally {
        setBusy(false);
    }
});

graphSelect.addEventListener("change", loadGraph);
restart.addEventListener("click", loadGraph);

async function start() {
    try {
        const graphs = await api("/graphs");
        for (const entry of graphs) graphSelect.add(new Option(entry.title, entry.id));
        await loadGraph();
    } catch (error) {
        heading.textContent = "Exercise unavailable";
        feedback.textContent = error.message;
    }
}

start();