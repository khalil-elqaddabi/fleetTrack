const {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
} = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const s3Client = require("../config/s3");

const BUCKET = process.env.S3_BUCKET || "fleettrack-documents";
const PRESIGNED_URL_TTL = 15 * 60;

const uploadFile = async ({ key, body, contentType = "application/octet-stream" }) => {
  if (!key || !body) throw new Error("File key and body are required");
  const buffer = Buffer.isBuffer(body) ? body : Buffer.from(body);
  await s3Client.send(new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    Body: buffer,
    ContentType: contentType,
  }));
  return { bucket: BUCKET, s3Key: key, sizeBytes: buffer.length, contentType };
};

const deleteFile = async (key) => {
  if (!key) throw new Error("File key is required");
  await s3Client.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
  return { bucket: BUCKET, s3Key: key, deleted: true };
};

const createPresignedDownloadUrl = async (key, expiresIn = PRESIGNED_URL_TTL, bucket = BUCKET) => {
  if (!key) throw new Error("File key is required");
  const command = new GetObjectCommand({ Bucket: bucket, Key: key });
  return getSignedUrl(s3Client, command, {
    expiresIn: Math.min(Math.max(Number(expiresIn) || PRESIGNED_URL_TTL, 1), PRESIGNED_URL_TTL),
  });
};

module.exports = { uploadFile, deleteFile, createPresignedDownloadUrl, PRESIGNED_URL_TTL };
