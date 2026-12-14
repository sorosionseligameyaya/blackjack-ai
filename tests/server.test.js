const { test } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { spawn } = require("node:child_process");
const path = require("node:path");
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

test("Dependabot vérifie les dépendances npm chaque semaine", () => {
  const config = require("node:fs").readFileSync(path.join(__dirname, "../.github/dependabot.yml"), "utf8");
  assert.ok(config.includes('package-ecosystem: "npm"'));
  assert.ok(config.includes('interval: "weekly"'));
});

test("Les fichiers de configuration protègent les secrets et fixent Node 20", () => {
  const root = path.join(__dirname, "..");
  const ignore = require("node:fs").readFileSync(path.join(root, ".gitignore"), "utf8");
  const nvm = require("node:fs").readFileSync(path.join(root, ".nvmrc"), "utf8").trim();
  const ignored = ignore.split("\n");
  for (const entry of ["node_modules/", ".env", ".env.*", "!.env.example"]) {
    assert.ok(ignored.includes(entry), "Règle .gitignore absente : " + entry);
  }
  assert.equal(nvm, "20");
});

test("L'audit des règles documente les limites du contrôle contre As", () => {
  const rules = require("node:fs").readFileSync(path.join(__dirname, "../RULES.md"), "utf8");
  assert.ok(rules.includes("315 cellules de comparaison"));
  assert.ok(rules.includes("35 cellules contre As"));
  assert.ok(rules.includes("ne précise pas explicitement le moment du contrôle"));
  assert.ok(rules.includes("Perfect Pairs et 21+3"));
});

test("README, interface et changelog correspondent à la version du package", () => {
  const root = path.join(__dirname, "..");
  const readme = require("node:fs").readFileSync(path.join(root, "README.md"), "utf8");
  const changelog = require("node:fs").readFileSync(path.join(root, "CHANGELOG.md"), "utf8");
  const html = require("node:fs").readFileSync(path.join(root, "public/index.html"), "utf8");
  const majorMinor = packageInfo.version.split(".").slice(0, 2).join(".");
  assert.ok(readme.includes("Version applicative : **" + packageInfo.version + "**"));
  assert.ok(changelog.includes("v" + packageInfo.version));
  assert.ok(html.includes("VERSION " + majorMinor));
  assert.ok(readme.includes("7 982 décisions de stratégie"));
});

test("Le projet déclare Node 20 et les commandes npm attendues", () => {
  assert.match(packageInfo.scripts.check, /node --check serveur\.js/);
  assert.equal(packageInfo.engines.node, ">=20");
  assert.equal(packageInfo.scripts.start, "node serveur.js");
  assert.equal(packageInfo.scripts.test, "node --test");
  assert.ok(Number(process.versions.node.split(".")[0]) >= 20);
});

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

test("La commande de production démarre réellement le serveur", async t => {
  const child = spawn(process.execPath, [path.join(__dirname, "../serveur.js")], {
    env: { ...process.env, PORT: "0" }
  });
  t.after(() => { if (child.exitCode === null) child.kill("SIGTERM"); });
  const startup = await new Promise((resolve, reject) => {
    let output = "";
    const timeout = setTimeout(() => reject(new Error("Délai de démarrage dépassé")), 8000);
    child.stdout.on("data", chunk => {
      output += chunk.toString();
      const match = output.match(/actif sur le port (\d+)/);
      if (match) { clearTimeout(timeout); resolve({ port: Number(match[1]), output }); }
    });
    child.stderr.on("data", chunk => { output += chunk.toString(); });
    child.on("error", error => { clearTimeout(timeout); reject(error); });
    child.on("exit", code => {
      if (code !== null && code !== 0) { clearTimeout(timeout); reject(new Error("Serveur arrêté avec le code " + code + " : " + output)); }
    });
  });
  assert.ok(startup.port > 0);
  assert.match(startup.output, new RegExp("BLACKJACK AI v" + packageInfo.version.replaceAll(".", "\\.") + " actif"));
  const health = await request({ address: () => ({ port: startup.port }) }, "/health");
  assert.equal(health.status, 200);
  assert.equal(JSON.parse(health.body).version, packageInfo.version);
  child.kill("SIGTERM");
});

test("Le serveur n'expose pas l'en-tête X-Powered-By", async t => {
  const server = app.listen(0);
  t.after(() => new Promise(resolve => server.close(resolve)));

  const response = await request(server, "/api/status");
  assert.equal(response.status, 200);
  assert.equal(response.headers["x-powered-by"], undefined);
});
