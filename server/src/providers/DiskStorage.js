const fs = require("fs");
const path = require("path");
const uploadConfig = require("../configs/upload");

function resolveInside(folder, file) {
  const filePath = path.resolve(folder, path.basename(file));

  if (!filePath.startsWith(folder + path.sep)) {
    throw new Error("Caminho de arquivo inválido");
  }

  return filePath;
}

class DiskStorage {
  async saveFile(file) {

    await fs.promises.rename(
      resolveInside(uploadConfig.TMP_FOLDER, file),
      resolveInside(uploadConfig.UPLOADS_FOLDER, file),
    );

    return file;
  }

  async deleteFile(file) {
    const filePath = resolveInside(uploadConfig.UPLOADS_FOLDER, file);

    try {
      await fs.promises.stat(filePath);
    } catch {
      return;
    }

    await fs.promises.unlink(filePath);
  }
}

module.exports = DiskStorage;
