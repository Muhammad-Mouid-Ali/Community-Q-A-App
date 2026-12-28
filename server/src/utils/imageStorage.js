const fs = require('fs');
const path = require('path');
const { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');

// Where uploaded images are kept:
// - normally in server/uploads/<folder>/ (gitignored)
// - in a storage bucket when BUCKET is set. The live server on Railway uses this,
//   because files on its own disk are lost at every deploy.
// Either way the database stores "/uploads/<folder>/<name>" and the server sends the image.
const UPLOAD_ROOT = path.join(__dirname, '../../uploads');
const { BUCKET, ENDPOINT, REGION, ACCESS_KEY_ID, SECRET_ACCESS_KEY } = process.env;

const s3 = BUCKET
  ? new S3Client({
      endpoint: ENDPOINT,
      region: REGION || 'auto',
      credentials: { accessKeyId: ACCESS_KEY_ID, secretAccessKey: SECRET_ACCESS_KEY },
    })
  : null;

// file is multer's file object, with the image bytes in file.buffer
async function save(folder, name, file) {
  if (s3) {
    await s3.send(
      new PutObjectCommand({ Bucket: BUCKET, Key: `${folder}/${name}`, Body: file.buffer, ContentType: file.mimetype }),
    );
    return;
  }
  const dir = path.join(UPLOAD_ROOT, folder);
  await fs.promises.mkdir(dir, { recursive: true });
  await fs.promises.writeFile(path.join(dir, name), file.buffer);
}

// Deletes an image we stored, given its URL ("/uploads/avatars/x.png").
// Anything that isn't one of our uploads (an external URL, null) is ignored,
// and so is a file that's already gone.
async function remove(url) {
  if (typeof url !== 'string' || !url.startsWith('/uploads/')) return;
  const key = url.slice('/uploads/'.length);
  try {
    if (s3) {
      await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
      return;
    }
    const filePath = path.resolve(UPLOAD_ROOT, key);
    if (!filePath.startsWith(UPLOAD_ROOT + path.sep)) return; // never delete outside uploads/
    await fs.promises.unlink(filePath);
  } catch (err) {
    if (err.code !== 'ENOENT') console.error(`Could not delete ${url}:`, err.message);
  }
}

// GET /uploads/:folder/:name when the images are in the bucket. The bucket is private,
// so the server reads the image and passes it on.
async function sendFromBucket(req, res, next) {
  const { folder, name } = req.params;
  let image;
  try {
    image = await s3.send(new GetObjectCommand({ Bucket: BUCKET, Key: `${folder}/${name}` }));
  } catch (err) {
    if (err.name === 'NoSuchKey') return next(); // falls through to the normal 404
    throw err;
  }
  res.setHeader('Content-Type', image.ContentType);
  // Every upload gets a new name, so browsers can keep an image for good.
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.send(Buffer.from(await image.Body.transformToByteArray()));
}

module.exports = { save, remove, sendFromBucket, usesBucket: Boolean(s3), UPLOAD_ROOT };
