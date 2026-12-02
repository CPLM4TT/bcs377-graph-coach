const form = document.querySelector("#login-form");
const message = document.querySelector("#login-message");
const button = form.querySelector("button");

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    button.disabled = true;
    message.textContent = "Signing in…";

    try {
        const response = await fetch("/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(Object.fromEntries(new FormData(form)))
        });

        const result = await response.json();
        message.textContent = result.message;

        if (response.ok) {
            window.location.assign("/practice");
        }
    } catch {
        message.textContent = "Could not sign in. Try again.";
    } finally {
        button.disabled = false;
    }
});