jest.mock("../models/Trajet", () => ({ findById: jest.fn() }));
jest.mock("../services/missionOrderStorageService", () => ({ storeMissionOrderPdf: jest.fn() }));
jest.mock("../services/storageService", () => ({ createPresignedDownloadUrl: jest.fn() }));

const Trajet = require("../models/Trajet");
const missionOrderStorageService = require("../services/missionOrderStorageService");
const storageService = require("../services/storageService");
const { getMissionOrderUrl } = require("./trajetController");

const invoke = async (user, tripId = "trip-1") => {
  const req = { params: { id: tripId }, user };
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };
  const next = jest.fn();
  await getMissionOrderUrl(req, res, next);
  return { res, next };
};

describe("mission order signed URL controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Trajet.findById.mockResolvedValue({
      _id: "trip-1",
      chauffeurId: { toString: () => "driver-1" },
      s3Key: "mission-orders/trip-1/order.pdf",
    });
    storageService.createPresignedDownloadUrl.mockResolvedValue("https://object-store/signed");
  });

  test("allows Admin and requests a 900-second signed URL", async () => {
    const { res, next } = await invoke({ role: "ADMIN", userId: "admin-1" });
    expect(next).not.toHaveBeenCalled();
    expect(storageService.createPresignedDownloadUrl).toHaveBeenCalledWith(
      "mission-orders/trip-1/order.pdf",
      900,
    );
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ success: true, url: "https://object-store/signed", expiresIn: 900 });
  });

  test("allows assigned Chauffeur and denies another Chauffeur", async () => {
    const assigned = await invoke({ role: "CHAUFFEUR", userId: "driver-1" });
    expect(assigned.res.status).toHaveBeenCalledWith(200);
    const denied = await invoke({ role: "CHAUFFEUR", userId: "driver-2" });
    expect(denied.res.status).toHaveBeenCalledWith(403);
    expect(storageService.createPresignedDownloadUrl).toHaveBeenCalledTimes(1);
  });

  test("returns 404 for a missing trip", async () => {
    Trajet.findById.mockResolvedValueOnce(null);
    const { res } = await invoke({ role: "ADMIN", userId: "admin-1" });
    expect(res.status).toHaveBeenCalledWith(404);
    expect(storageService.createPresignedDownloadUrl).not.toHaveBeenCalled();
  });

  test("generates and uploads a PDF if no key exists, and hides storage error details", async () => {
    Trajet.findById.mockResolvedValueOnce({
      _id: "trip-1",
      chauffeurId: { toString: () => "driver-1" },
      s3Key: null,
    });
    missionOrderStorageService.storeMissionOrderPdf.mockResolvedValueOnce({
      bucket: "fleettrack-documents",
      s3Key: "mission-orders/trip-1/order.pdf",
    });
    const stored = await invoke({ role: "ADMIN", userId: "admin-1" });
    expect(missionOrderStorageService.storeMissionOrderPdf).toHaveBeenCalled();
    expect(storageService.createPresignedDownloadUrl).toHaveBeenCalledWith(
      "mission-orders/trip-1/order.pdf",
      900,
      "fleettrack-documents",
    );
    expect(stored.res.status).toHaveBeenCalledWith(200);

    storageService.createPresignedDownloadUrl.mockRejectedValueOnce(new Error("secret access key leaked"));
    const failed = await invoke({ role: "ADMIN", userId: "admin-1" });
    expect(failed.next).toHaveBeenCalledWith(expect.objectContaining({
      statusCode: 502,
      message: "Mission order storage is temporarily unavailable",
    }));
    expect(failed.next.mock.calls[0][0].message).not.toMatch(/secret access key/i);
  });

  test("maps a PDF upload failure to a safe storage error", async () => {
    Trajet.findById.mockResolvedValueOnce({
      _id: "trip-1",
      chauffeurId: { toString: () => "driver-1" },
      s3Key: null,
    });
    missionOrderStorageService.storeMissionOrderPdf.mockRejectedValueOnce(
      new Error("provider credentials must not leak"),
    );
    const { next } = await invoke({ role: "ADMIN", userId: "admin-1" });
    expect(next).toHaveBeenCalledWith(expect.objectContaining({
      statusCode: 502,
      message: "Mission order storage is temporarily unavailable",
    }));
  });
});
