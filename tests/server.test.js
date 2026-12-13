const { test } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const app = require("../serveur");
const packageInfo = require("../package.json");

function request(server, route) {
  const address = server.address();
  return new Promise((resolve, reject) => {
    http.get({ hostname: "127.0.0.1", port: address.port, path: route }, response => {
      let body = "";
      response.setEncoding("utf8");
      response.on("data", chunk => { body += chunk; });
      response.on("end", () => resolve({ status: response.statusCode, headers: response.headers, body }));
    }).on("error", reject);
  });
}

test("Les routes health et status répondent avec la version du package", async t => {
  const server = app.listen(0);
  t.after(() => new Promise(resolve => server.close(resolve)));

  const health = await request(server, "/health");
  assert.equal(health.status, 200);
  const healthData = JSON.parse(health.body);
  assert.equal(healthData.success, true);
  assert.equal(healthData.status, "healthy");
  assert.equal(healthData.version, packageInfo.version);

  const status = await request(server, "/api/status");
  assert.equal(status.status, 200);
  const statusData = JSON.parse(status.body);
  assert.equal(statusData.version, packageInfo.version);
});

test("La route principale sert bien l'application BLACKJACK AI", async t => {
  const server = app.listen(0);
  t.after(() => new Promise(resolve => server.close(resolve)));

  const response = await request(server, "/");
  assert.equal(response.status, 200);
  assert.match(response.headers["content-type"], /text\/html/);
  assert.match(response.body, /BLACKJACK AI/);
  assert.ok(response.body.includes("VERSION " + packageInfo.version.split(".")[0]));
});

test("Le serveur n'expose pas l'en-tête X-Powered-By", async t => {
  const server = app.listen(0);
  t.after(() => new Promise(resolve => server.close(resolve)));

  const response = await request(server, "/api/status");
  assert.equal(response.status, 200);
  assert.equal(response.headers["x-powered-by"], undefined);
});
