const express = require("express");
const path = require("node:path");
const { Pool } = require("pg");
const { promisify } = require("node:util");
const session = require("express-session");
const PgSessionStore = require("connect-pg-simple")(session);
const { rateLimit } = require("express-rate-limit");
const { hashPassword, verifyPassword } = require("./passwords");

const app = express();
const port = process.env.PORT || 8082;
const isProduction = process.env.NODE_ENV === "production";
const sessionSecret = process.env.SESSION_SECRET;
const cookieName = "graph_coach.sid";
const cookieOptions = { httpOnly: true, sameSite: "lax", secure: isProduction, path: "/" };

if (!process.env.DATABASE_URL) {
    throw new Error("Set DATABASE_URL in your .env file.");
}

if (!sessionSecret || sessionSecret.length < 32) {
    throw new Error("Set SESSION_SECRET to a random value with at least 32 characters.");
}

if (isProduction) {
    app.set("trust proxy", 1);
}

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 5000
});

pool.on("error", (error) => console.error("Database connection error:", error.code));

const authLimit = () => rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    message: { message: "Too many attempts. Try again in 15 minutes." }
});

app.use(express.json({ limit: "4kb" }));
app.use(express.static(path.join(__dirname, "public")));
app.use(session({
    store: new PgSessionStore({ pool, tableName: "sessions" }),
    secret: sessionSecret,
    name: cookieName,
    resave: false,
    saveUninitialized: false,
    cookie: { ...cookieOptions, maxAge: 8 * 60 * 60 * 1000 }
}));

app.get("/api/health", (_request, response) => {
    response.json({ status: "ok" });
});

app.post("/api/signup", requireJson, authLimit(), async (request, response) => {
    const body = request.body ?? {};
    const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!/^[a-z0-9_]{3,24}$/.test(username)) {
        return response.status(400).json({
            message: "Use 3–24 letters, numbers, or underscores for your username."
        });
    }

    if (username === "test") {
        return response.status(400).json({ message: "Choose another username." });
    }

    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return response.status(400).json({ message: "Enter a valid email address." });
    }

    if (password.length < 12 || password.length > 128) {
        return response.status(400).json({ message: "Use a password with 12–128 characters." });
    }

    try {
        const passwordHash = await hashPassword(password);
        const result = await pool.query(
            "INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) " +
            "ON CONFLICT DO NOTHING RETURNING id",
            [username, email, passwordHash]
        );

        if (result.rowCount === 0) {
            return response.status(409).json({
                message: "That username or email is already in use."
            });
        }

        return response.status(201).json({ message: "Your account was created." });
    } catch (error) {
        console.error("Signup failed:", error.code);
        return response.status(500).json({ message: "Could not create your account. Try again." });
    }
});

function requireJson(request, response, next) {
    if (!request.is("application/json")) {
        return response.status(415).json({ message: "Send an application/json request." });
    }
    next();
}

app.post("/api/login", requireJson, authLimit(), async (request, response) => {
    const body = request.body ?? {};
    const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    const invalidLogin = { message: "Username or password is incorrect." };
    if (!/^[a-z0-9_]{3,24}$/.test(username) || password.length === 0 || password.length > 128) {
        return response.status(401).json(invalidLogin);
    }

    try {
        const result = await pool.query(
            "SELECT id, password_hash FROM users WHERE username = $1",
            [username]
        );
        const user = result.rows[0];
        const passwordMatches = await verifyPassword(password, user?.password_hash);

        if (!user || !passwordMatches) {
            return response.status(401).json(invalidLogin);
        }

        await promisify(request.session.regenerate).call(request.session);
        request.session.userId = user.id;
        await promisify(request.session.save).call(request.session);

        return response.json({ message: "You are signed in." });
    } catch (error) {
        console.error("Sign-in failed:", error.code ?? error.name);
        return response.status(500).json({ message: "Could not sign in. Try again." });
    }
});

app.post("/api/logout", requireJson, async (request, response) => {
    try {
        await promisify(request.session.destroy).call(request.session);
        response.clearCookie(cookieName, cookieOptions);
        return response.json({ message: "You are signed out." });
    } catch (error) {
        console.error("Sign-out failed:", error.code ?? error.name);
        return response.status(500).json({ message: "Could not sign out. Try again." });
    }
});

app.use("/api/practice", require("./practice-routes"));

app.get("/practice", (request, response) => {
    response.set("Cache-Control", "no-store");

    if (!request.session.userId) {
        return response.redirect("/login.html");
    }

    return response.sendFile(path.join(__dirname, "private", "practice.html"));
});

app.listen(port, () => {
    console.log("Graph Coach is running on port " + port + ".");
});