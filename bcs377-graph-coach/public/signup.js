const form = document.querySelector("#signup-form");
const message = document.querySelector("#signup-message");
const button = form.querySelector("button");

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    button.disabled = true;
    message.textContent = "Creating your account…";

    try {
        const response = await fetch("/api/signup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(Object.fromEntries(new FormData(form)))
        });

        const result = await response.json();
        message.textContent = result.message;

        if (response.ok) {
            form.reset();
        }
    } catch {
        message.textContent = "Could not create your account. Try again.";
    } finally {
        button.disabled = false;
    }
});