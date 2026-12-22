require("express-async-errors");

const fs = require("fs");
const path = require("path");

// Carrega server/.env quando ele existe (desenvolvimento local).
// Em produção, as variáveis vêm do provedor e este passo é ignorado.
const envPath = path.resolve(__dirname, "..", ".env");
if (typeof process.loadEnvFile === "function" && fs.existsSync(envPath)) {
  process.loadEnvFile(envPath);
}

// Falha cedo e com mensagem clara: sem JWT_SECRET, o login quebraria
// depois com um erro genérico do jsonwebtoken.
if (!process.env.JWT_SECRET) {
  throw new Error(
    "JWT_SECRET não definido. Crie server/.env a partir de server/.env.example " +
      "com um segredo novo (ex.: node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\") " +
      "ou defina a variável no ambiente do provedor. Requer Node 20.12+ para ler o .env automaticamente."
  );
}

const swaggerDocument = require("./docs/swagger.json");
const swaggerUI = require("swagger-ui-express");
const uploadConfig = require("./configs/upload");
const AppError = require("./utils/AppError");
const express = require("express");
const cors = require("cors");
const multer = require("multer");

const app = express();

app.use("/avatar", express.static(uploadConfig.UPLOADS_FOLDER));

const demoExercisePath = path.resolve(__dirname, "..", "exercises", "gif")
app.use("/exercise/demo", express.static(demoExercisePath));

const thumbExercisesPath = path.resolve(__dirname, "..", "exercises", "thumb")
app.use("/exercise/thumb", express.static(thumbExercisesPath));


const routes = require("./routes");

app.use(express.json());
app.use(cors());

app.use('/api-docs', swaggerUI.serve, swaggerUI.setup(swaggerDocument));

app.use(routes);

app.use((err, request, response, next) => {
  if (err instanceof AppError) {
    return response.status(err.statusCode).json({
      status: "error",
      message: err.message,
    });
  }

  // Erros do upload (multer) são erro do cliente, não do servidor:
  // arquivo acima do limite vira 413 e os demais viram 400.
  if (err instanceof multer.MulterError) {
    const statusCode = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "Imagem muito grande. O limite é 5 MB."
        : "Não foi possível processar o upload da imagem.";

    return response.status(statusCode).json({
      status: "error",
      message,
    });
  }

  console.error(err);

  return response.status(500).json({
    status: "error",
    message: "Internal server error",
  });
});

const PORT = 3333;
app.listen(PORT, () => console.log(`Server is running on Port ${PORT}`));