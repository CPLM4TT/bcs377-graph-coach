const { randomBytes, scrypt, timingSafeEqual } = require("node:crypto");
const { promisify } = require("node:util");

const deriveKey = promisify(scrypt);
const options = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

async function hashPassword(password) {
    const salt = randomBytes(16);
    const key = await deriveKey(password, salt, 64, options);

    return ["scrypt", options.N, options.r, options.p,
        salt.toString("hex"), key.toString("hex")].join("$");
}

// A missing account still performs the same amount of password-hashing work.
const dummyHash = ["scrypt", options.N, options.r, options.p,
    "00".repeat(16), "00".repeat(64)].join("$");

async function verifyPassword(password, savedHash = dummyHash) {
    const [algorithm, n, r, p, saltHex, keyHex] = savedHash.split("$");

    if (algorithm !== "scrypt" || n !== String(options.N) ||
        r !== String(options.r) || p !== String(options.p) ||
        !/^[0-9a-f]{32}$/.test(saltHex) || !/^[0-9a-f]{128}$/.test(keyHex)) {
        return false;
    }

    const key = await deriveKey(password, Buffer.from(saltHex, "hex"), 64, options);
    return timingSafeEqual(key, Buffer.from(keyHex, "hex"));
}

module.exports = { hashPassword, verifyPassword };