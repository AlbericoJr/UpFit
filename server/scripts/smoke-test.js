// Smoke test do server do UpFit — roda na CI e localmente.
//
// Pré-requisitos: banco migrado e com seed, server no ar na porta 3333
// (JWT_SECRET definido). Uso: node scripts/smoke-test.js
// Sai com código 1 se qualquer verificação falhar.

const BASE_URL = process.env.SMOKE_BASE_URL || "http://localhost:3333";

const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=",
  "base64"
);

let failures = 0;

function check(name, condition, detail) {
  if (condition) {
    console.log(`ok - ${name}`);
  } else {
    failures += 1;
    console.error(`FALHOU - ${name}${detail ? ` (${detail})` : ""}`);
  }
}

async function main() {
  const email = `smoke-${Date.now()}@example.com`;
  const password = "senha-smoke-123";

  // 1. Cadastro
  const createResponse = await fetch(`${BASE_URL}/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Smoke Test", email, password }),
  });
  check("cadastro responde 201", createResponse.status === 201, `status ${createResponse.status}`);

  // 2. Login sem vazar o hash da senha
  const loginResponse = await fetch(`${BASE_URL}/sessions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const loginBody = await loginResponse.json().catch(() => ({}));
  check("login responde 201", loginResponse.status === 201, `status ${loginResponse.status}`);
  check("login devolve token", typeof loginBody.token === "string" && loginBody.token.length > 0);
  check(
    "login não devolve o hash da senha",
    loginBody.user && !("password" in loginBody.user)
  );

  const token = loginBody.token;
  const authHeaders = { Authorization: `Bearer ${token}` };

  // 3. Upload de arquivo que não é imagem: 400 com mensagem clara
  const textForm = new FormData();
  textForm.append("avatar", new Blob(["não sou imagem"], { type: "text/plain" }), "nota.txt");
  const textResponse = await fetch(`${BASE_URL}/users/avatar`, {
    method: "PATCH",
    headers: authHeaders,
    body: textForm,
  });
  const textBody = await textResponse.json().catch(() => ({}));
  check(
    "upload de texto é barrado com 400",
    textResponse.status === 400,
    `status ${textResponse.status}`
  );
  check(
    "mensagem do 400 explica o formato",
    typeof textBody.message === "string" && textBody.message.includes("Formato de imagem"),
    textBody.message
  );

  // 4. Upload acima do limite de 5 MB: 413
  const bigForm = new FormData();
  bigForm.append(
    "avatar",
    new Blob([Buffer.alloc(5 * 1024 * 1024 + 1)], { type: "image/png" }),
    "grande.png"
  );
  const bigResponse = await fetch(`${BASE_URL}/users/avatar`, {
    method: "PATCH",
    headers: authHeaders,
    body: bigForm,
  });
  check("upload acima de 5 MB é barrado com 413", bigResponse.status === 413, `status ${bigResponse.status}`);

  // 5. Upload de imagem válida: 200, sem hash na resposta
  const pngForm = new FormData();
  pngForm.append("avatar", new Blob([PNG_1X1], { type: "image/png" }), "avatar.png");
  const pngResponse = await fetch(`${BASE_URL}/users/avatar`, {
    method: "PATCH",
    headers: authHeaders,
    body: pngForm,
  });
  const pngBody = await pngResponse.json().catch(() => ({}));
  check("upload de PNG válido responde 200", pngResponse.status === 200, `status ${pngResponse.status}`);
  check("avatar não devolve o hash da senha", !("password" in pngBody));
  check("avatar fica registrado", typeof pngBody.avatar === "string" && pngBody.avatar.length > 0);

  if (failures > 0) {
    console.error(`\nSmoke test: ${failures} verificação(ões) falharam.`);
    process.exit(1);
  }

  console.log("\nSmoke test: todas as verificações passaram.");
}

main().catch((error) => {
  console.error("Smoke test quebrou:", error.message);
  process.exit(1);
});
