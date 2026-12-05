jest.mock("../services/authService", () => ({
  register: jest.fn(),
  login: jest.fn(),
  refreshAccessToken: jest.fn(),
}));

const authService = require("../services/authService");
const { login, register } = require("./authController");

const response = () => ({
  status: jest.fn().mockReturnThis(),
  json: jest.fn().mockReturnThis(),
});

describe("existing authentication response contracts", () => {
  beforeEach(() => jest.clearAllMocks());

  test("login retains user fields and both token fields", async () => {
    authService.login.mockResolvedValueOnce({
      user: { _id: "user-1", firstName: "Ada", lastName: "Driver", email: "ada@example.test", role: "CHAUFFEUR", isActive: true },
      accessToken: "access-test",
      refreshToken: "refresh-test",
    });
    const res = response();
    await login({ body: { email: "ada@example.test", password: "pw" } }, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      user: expect.objectContaining({ id: "user-1", firstName: "Ada", lastName: "Driver", isActive: true }),
      accessToken: "access-test",
      refreshToken: "refresh-test",
    }));
  });

  test("register retains user fields and both token fields", async () => {
    authService.register.mockResolvedValueOnce({
      user: { _id: "user-2", firstName: "Sam", lastName: "Driver", email: "sam@example.test", role: "CHAUFFEUR", isActive: true },
      accessToken: "access-test",
      refreshToken: "refresh-test",
    });
    const res = response();
    await register({ body: { firstName: "Sam", lastName: "Driver", email: "sam@example.test", password: "pw" } }, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      user: expect.objectContaining({ id: "user-2", firstName: "Sam", lastName: "Driver", isActive: true }),
      accessToken: "access-test",
      refreshToken: "refresh-test",
    }));
  });
});
