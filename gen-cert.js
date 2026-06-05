const selfsigned = require("selfsigned");
const fs = require("fs");

const attrs = [{ name: "commonName", value: "localhost" }];

const pems = selfsigned.generate(attrs, {
  algorithm: "sha256",
  days: 365,
  keySize: 2048
});

fs.mkdirSync("certs", { recursive: true });

fs.writeFileSync("certs/key.pem", pems.private);
fs.writeFileSync("certs/cert.pem", pems.cert);

console.log("TLS cert generated");
