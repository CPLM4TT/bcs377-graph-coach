const express = require("express");
const path = require("node:path");

const app = express();
const port = process.env.PORT || 8082;

app.get("/api/health", (_request, response) => {
    response.json({ status: "ok" });
});

app.use(express.static(path.join(__dirname, "public")));

app.listen(port, () => {
    console.log(`Graph Coach is running on port ${port}.`);
});