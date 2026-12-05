const { S3Client } = require("@aws-sdk/client-s3");

const endpoint = process.env.S3_ENDPOINT;
const client = new S3Client({
  region: process.env.S3_REGION || "us-east-1",
  ...(endpoint ? { endpoint } : {}),
  forcePathStyle: process.env.S3_FORCE_PATH_STYLE !== "false",
  credentials:
    process.env.S3_ACCESS_KEY && process.env.S3_SECRET_KEY
      ? {
          accessKeyId: process.env.S3_ACCESS_KEY,
          secretAccessKey: process.env.S3_SECRET_KEY,
        }
      : undefined,
});

module.exports = client;
