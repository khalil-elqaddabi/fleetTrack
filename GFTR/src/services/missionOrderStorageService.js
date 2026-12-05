const Trajet = require("../models/Trajet");
const trajetPdfService = require("./trajetPdfService");
const storageService = require("./storageService");

const storeMissionOrderPdf = async (trajetId, user) => {
  const buffer = await trajetPdfService.generateTrajetPdfBuffer(trajetId, user);
  const key = `mission-orders/${trajetId}/ordre-mission-${trajetId}.pdf`;
  const metadata = await storageService.uploadFile({
    key,
    body: buffer,
    contentType: "application/pdf",
  });
  const trajet = await Trajet.findByIdAndUpdate(
    trajetId,
    { bucket: metadata.bucket, s3Key: metadata.s3Key, sizeBytes: metadata.sizeBytes },
    { new: true, runValidators: true },
  );
  if (!trajet) {
    const error = new Error("Trip not found while saving mission order metadata");
    error.statusCode = 404;
    throw error;
  }
  return metadata;
};

module.exports = { storeMissionOrderPdf };
