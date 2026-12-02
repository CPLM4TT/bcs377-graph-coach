const form = document.querySelector("#logout-form");
const message = document.querySelector("#logout-message");
const button = form.querySelector("button");

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    button.disabled = true;
    message.textContent = "Signing out…";

    try {
        const response = await fetch("/api/logout", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(Object.fromEntries(new FormData(form)))
        });

        const result = await response.json();
        message.textContent = result.message;

        if (response.ok) {
            window.location.replace("/login.html");
        }
    } catch {
        message.textContent = "Could not sign out. Try again.";
    } finally {
        button.disabled = false;
    }
});