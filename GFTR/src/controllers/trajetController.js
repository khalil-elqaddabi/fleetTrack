const trajetService = require("../services/trajetService");
const trajetPdfService = require("../services/trajetPdfService");
const Trajet = require("../models/Trajet");

const createTrajet = async (req, res, next) => {
  try {
    const trajet = await trajetService.createTrajet(req.body);

    res.status(201).json({
      success: true,
      message: "Trajet created successfully",
      trajet,
    });
  } catch (error) {
    next(error);
  }
};

const getAllTrajets = async (req, res, next) => {
  try {
    const trajets = await trajetService.getAllTrajets();

    res.status(200).json({
      success: true,
      trajets,
    });
  } catch (error) {
    next(error);
  }
};

const getTrajetById = async (req, res, next) => {
  try {
    const trajet = await trajetService.getTrajetById(req.params.id);

    // Chauffeur can only access his own trajet
    if (
      req.user.role === "CHAUFFEUR" &&
      trajet.chauffeurId._id.toString() !== req.user.userId.toString()
    ) {
      const error = new Error("You can only access your own trajets");

      error.statusCode = 403;

      throw error;
    }

    res.status(200).json({
      success: true,
      trajet,
    });
  } catch (error) {
    next(error);
  }
};

const getMyTrajets = async (req, res, next) => {
  try {
    const trajets = await trajetService.getMyTrajets(req.user.userId);

    res.status(200).json({
      success: true,
      trajets,
    });
  } catch (error) {
    next(error);
  }
};

const updateTrajet = async (req, res, next) => {
  try {
    const trajet = await trajetService.updateTrajet(req.params.id, req.body);

    res.status(200).json({
      success: true,
      message: "Trajet updated successfully",
      trajet,
    });
  } catch (error) {
    next(error);
  }
};

const updateTrajetStatus = async (req, res, next) => {
  try {
    const trajet = await trajetService.updateTrajetStatus(
      req.params.id,
      req.body.status,
      {
        userId: req.user.userId,
        role: req.user.role,
      },
    );

    res.status(200).json({
      success: true,
      message: "Trajet status updated successfully",
      trajet,
    });
  } catch (error) {
    next(error);
  }
};

const updateMileageAndFuel = async (req, res, next) => {
  try {
    const trajet = await trajetService.updateMileageAndFuel(
      req.params.id,
      req.user.userId,
      req.body,
    );

    res.status(200).json({
      success: true,
      message: "Mileage and fuel updated successfully",
      trajet,
    });
  } catch (error) {
    next(error);
  }
};

const deleteTrajet = async (req, res, next) => {
  try {
    const trajet = await trajetService.deleteTrajet(req.params.id);

    res.status(200).json({
      success: true,
      message: "Trajet deleted successfully",
      trajet,
    });
  } catch (error) {
    next(error);
  }
};

const downloadTrajetPdf = async (req, res, next) => {
  try {
    const doc = await trajetPdfService.generateTrajetPdf(
      req.params.id,
      {
        userId: req.user.userId,
        role: req.user.role,
      }
    );

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="ordre-mission-${req.params.id}.pdf"`
    );

    doc.pipe(res);
    doc.end();
  } catch (error) {
    next(error);
  }
};

const getMissionOrderUrl = async (req, res, next) => {
  try {
    const trajet = await Trajet.findById(req.params.id);
    if (!trajet) {
      return res.status(404).json({ success: false, message: "Trajet not found" });
    }
    if (!trajet.chauffeurId) {
      const error = new Error("Assigned chauffeur is missing for this trip");
      error.statusCode = 409;
      throw error;
    }

    const isAdmin = req.user.role === "ADMIN";
    const isAssignedChauffeur =
      req.user.role === "CHAUFFEUR" &&
      trajet.chauffeurId.toString() === req.user.userId.toString();
    if (!isAdmin && !isAssignedChauffeur) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to access this mission order",
      });
    }

    if (!trajet.s3Key) {
      const missionOrderStorageService = require("../services/missionOrderStorageService");
      const metadata = await missionOrderStorageService.storeMissionOrderPdf(
        trajet._id,
        { userId: req.user.userId, role: req.user.role },
      );
      trajet.bucket = metadata.bucket;
      trajet.s3Key = metadata.s3Key;
    }

    const expiresIn = 900;
    const storageService = require("../services/storageService");
    const url = trajet.bucket
      ? await storageService.createPresignedDownloadUrl(trajet.s3Key, expiresIn, trajet.bucket)
      : await storageService.createPresignedDownloadUrl(trajet.s3Key, expiresIn);
    return res.status(200).json({ success: true, url, expiresIn });
  } catch (error) {
    if (!error.statusCode) {
      const safeError = new Error("Mission order storage is temporarily unavailable");
      safeError.statusCode = 502;
      return next(safeError);
    }
    return next(error);
  }
};


module.exports = {
  createTrajet,
  getAllTrajets,
  getTrajetById,
  getMyTrajets,
  updateTrajet,
  deleteTrajet,
  updateMileageAndFuel,
  updateTrajetStatus,
  downloadTrajetPdf,
  getMissionOrderUrl,
};
