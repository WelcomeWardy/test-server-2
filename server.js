const fs = require("fs");
const https = require("https");
const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const multer = require("multer");

const app = express();
app.use(express.json());
app.use(express.static("public"));

const DB_FILE = "./db.json";
const SECRET = "cbom-dev-secret";

if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({ users: [] }, null, 2));
}

function loadDB() {
    return JSON.parse(fs.readFileSync(DB_FILE));
}

function saveDB(db) {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

/* ---------------- TLS CONFIG ---------------- */

const options = {
    key: fs.readFileSync("./certs/key.pem"),
    cert: fs.readFileSync("./certs/cert.pem")
};

/* ---------------- REGISTER ---------------- */

app.post("/register", async (req, res) => {
    const { email, password } = req.body;

    const db = loadDB();

    if (db.users.find(u => u.email === email)) {
        return res.status(400).send("User exists");
    }

    const hash = await bcrypt.hash(password, 10);

    db.users.push({ email, password: hash });

    saveDB(db);

    res.send("Registered");
});

/* ---------------- LOGIN ---------------- */

app.post("/login", async (req, res) => {
    const { email, password } = req.body;

    const db = loadDB();

    const user = db.users.find(u => u.email === email);

    if (!user) return res.status(400).send("Invalid");

    const ok = await bcrypt.compare(password, user.password);

    if (!ok) return res.status(400).send("Invalid");

    const token = jwt.sign(
        { email },
        SECRET,
        { algorithm: "HS256" }
    );

    res.json({ token });
});

/* ---------------- AUTH MIDDLEWARE ---------------- */

function auth(req, res, next) {
    const token = req.headers.authorization;

    if (!token) return res.status(401).send("No token");

    try {
        req.user = jwt.verify(token, SECRET);
        next();
    } catch {
        res.status(401).send("Invalid token");
    }
}

/* ---------------- PROFILE ---------------- */

app.get("/profile", auth, (req, res) => {
    res.json({
        email: req.user.email,
        tls: "HTTPS enabled",
        algorithms: [
            "bcrypt",
            "JWT-HS256",
            "AES-256-GCM (upload)",
            "SHA-256",
            "RSA cert (TLS)"
        ]
    });
});

/* ---------------- FILE UPLOAD + AES ENCRYPTION ---------------- */

const upload = multer({ dest: "uploads/" });

app.post("/upload", auth, upload.single("file"), (req, res) => {

    const key = crypto.randomBytes(32);
    const iv = crypto.randomBytes(16);

    const cipher = crypto.createCipheriv(
        "aes-256-gcm",
        key,
        iv
    );

    const input = fs.readFileSync(req.file.path);

    const encrypted = Buffer.concat([
        cipher.update(input),
        cipher.final()
    ]);

    fs.writeFileSync(req.file.path + ".enc", encrypted);

    res.json({
        message: "File encrypted",
        algorithm: "AES-256-GCM"
    });
});

/* ---------------- CBOM ENDPOINT ---------------- */

app.get("/crypto-assets", (req, res) => {
    res.json({
        tls: ["TLSv1.2", "TLSv1.3"],
        algorithms: [
            "AES-256-GCM",
            "bcrypt",
            "JWT-HS256",
            "SHA-256",
            "HMAC-SHA256"
        ],
        libraries: [
            "express",
            "jsonwebtoken",
            "bcrypt",
            "node:crypto"
        ],
        certificates: [
            "self-signed RSA certificate (TLS)"
        ]
    });
});

/* ---------------- START SERVER ---------------- */

https.createServer(options, app).listen(8443, () => {
    console.log("Running: https://localhost:8443");
});
