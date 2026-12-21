module.exports = {
  jwt: {
    // O segredo vem do ambiente (nunca do código): defina JWT_SECRET
    // no .env local ou nas variáveis do provedor. Veja server/.env.example.
    secret: process.env.JWT_SECRET,
    expiresIn: "1d",
  },
};
