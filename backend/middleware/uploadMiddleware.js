import multer from "multer";
import path from "path";

const ALLOWED_EXTENSIONS = new Set([".pdf", ".txt", ".md"]);
const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "text/plain",
  "text/markdown",
  "application/octet-stream",
]);

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || "").toLowerCase();
  const isValidExt = ALLOWED_EXTENSIONS.has(ext);
  const isValidMime = ALLOWED_MIME_TYPES.has(file.mimetype);

  if (!isValidExt || !isValidMime) {
    const err = new Error("Only .pdf, .txt, and .md files are supported");
    err.statusCode = 400;
    return cb(err, false);
  }

  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB max
  },
});

export default upload;
