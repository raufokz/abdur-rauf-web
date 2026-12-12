// Stands in for Formspree during tests. GET returns everything received so far.
import { createServer } from "node:http";

const received = [];
createServer((req, res) => {
  if (req.method !== "POST") return res.end(JSON.stringify(received));
  let body = "";
  req.on("data", (chunk) => (body += chunk));
  req.on("end", () => {
    const lead = JSON.parse(body);
    received.push(lead);
    res.statusCode = lead.message?.includes("mail server is down") ? 500 : 200;
    res.end("{}");
  });
}).listen(3919);
