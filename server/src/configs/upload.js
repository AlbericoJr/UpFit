const multer = require("multer");
const crypto = require("crypto");
const path = require("path");

const AppError = require("../utils/AppError");

const TMP_FOLDER = path.resolve(__dirname, "..", "..", "tmp");
const UPLOADS_FOLDER = path.resolve(TMP_FOLDER, "uploads");

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];

const MULTER = {
  storage: multer.diskStorage({
    destination: TMP_FOLDER,
    filename(request, file, callback) {
      const fileHash = crypto.randomBytes(10).toString("hex");
      const extension = path.extname(file.originalname).toLowerCase();
      const fileName = `${fileHash}${extension}`;

      return callback(null, fileName);
    },
  }),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter(request, file, callback) {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return callback(
        new AppError("Formato de imagem não suportado. Envie JPG, PNG ou WebP.", 400)
      );
    }

    return callback(null, true);
  },
};

module.exports = {
  TMP_FOLDER,
  UPLOADS_FOLDER,
  MULTER
}
