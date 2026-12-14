const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const HttpError = require('../utils/httpError');

// Uploaded files live in server/uploads/<folder>/ (gitignored) and are served at /uploads/... by index.js.
const UPLOAD_ROOT = path.join(__dirname, '../../uploads');
const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_IMAGE_MB = MAX_IMAGE_BYTES / (1024 * 1024);

// Allowed types, and the file extension we save each one with. We pick the extension
// ourselves instead of trusting the uploaded file's name.
const IMAGE_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

// The first bytes ("magic numbers") each real image type starts with. The browser's
// Content-Type can be faked, so after saving we check the file really is that kind of image.
function looksLike(mimetype, head) {
  if (mimetype === 'image/jpeg') return head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  if (mimetype === 'image/png') return head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (mimetype === 'image/webp') return head.toString('ascii', 0, 4) === 'RIFF' && head.toString('ascii', 8, 12) === 'WEBP';
  return false;
}

async function readHead(filePath) {
  const handle = await fs.promises.open(filePath, 'r');
  try {
    const head = Buffer.alloc(12);
    await handle.read(head, 0, 12, 0);
    return head;
  } finally {
    await handle.close();
  }
}

// Deletes a file we stored, given its public URL ("/uploads/avatars/x.png").
// Anything that isn't one of our uploads (an external URL, null) is ignored,
// and so is a file that's already gone.
async function removeUpload(url) {
  if (typeof url !== 'string' || !url.startsWith('/uploads/')) return;
  const filePath = path.resolve(UPLOAD_ROOT, url.slice('/uploads/'.length));
  if (!filePath.startsWith(UPLOAD_ROOT + path.sep)) return; // never delete outside uploads/
  try {
    await fs.promises.unlink(filePath);
  } catch (err) {
    if (err.code !== 'ENOENT') console.error(`Could not delete ${filePath}:`, err.message);
  }
}

// Builds the middleware that accepts ONE image in the multipart form field "image"
// and saves it to uploads/<folder>/. On success, req.file is set and
// req.file.url is the public URL to store in the database.
function uploadImage(folder) {
  const dir = path.join(UPLOAD_ROOT, folder);
  fs.mkdirSync(dir, { recursive: true });

  const upload = multer({
    storage: multer.diskStorage({
      destination: dir,
      // Random name: no clashes, no user-controlled paths, and a new URL each time so browsers don't show a cached old image.
      filename: (req, file, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}.${IMAGE_TYPES[file.mimetype]}`),
    }),
    limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
    fileFilter: (req, file, cb) => {
      if (IMAGE_TYPES[file.mimetype]) return cb(null, true);
      cb(new HttpError(400, 'Only JPEG, PNG or WebP images are allowed.'));
    },
  }).single('image');

  return (req, res, next) => {
    upload(req, res, async (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return next(new HttpError(413, `Image is too large. The maximum size is ${MAX_IMAGE_MB} MB.`));
        }
        if (err.code === 'LIMIT_UNEXPECTED_FILE' || err.code === 'LIMIT_FILE_COUNT') {
          return next(new HttpError(400, 'Send exactly one image, in the form field "image".'));
        }
        return next(new HttpError(400, `Upload failed: ${err.message}.`));
      }
      if (err) return next(err); // e.g. the 400 from fileFilter

      if (!req.file) {
        return next(new HttpError(400, 'No image was sent. Upload it as multipart/form-data in the field "image".'));
      }

      try {
        if (!looksLike(req.file.mimetype, await readHead(req.file.path))) {
          await removeUpload(`/uploads/${folder}/${req.file.filename}`);
          return next(new HttpError(400, 'The file is not a valid JPEG, PNG or WebP image.'));
        }
      } catch (readErr) {
        return next(readErr);
      }

      req.file.url = `/uploads/${folder}/${req.file.filename}`;
      next();
    });
  };
}

module.exports = { uploadImage, removeUpload, UPLOAD_ROOT, MAX_IMAGE_BYTES };
