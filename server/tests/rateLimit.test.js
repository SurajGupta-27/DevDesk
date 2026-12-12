// Rate limiting on /login: 10 failed attempts per IP per 15 min.
//
// This file has its own fresh limiter (Jest loads modules separately per
// test file), but the two tests below share it. The "successful logins"
// test therefore runs FIRST: successful logins don't count, so the
// limiter is still empty for the "failed logins" test.
const {
  app,
  request,
  DEFAULT_PASSWORD,
  createUser
} = require("./helpers");

describe("Login rate limit", () => {
  test("successful logins are never blocked (skipSuccessfulRequests)", async () => {
    await createUser({ email: "frequent@example.com" });

    for (let i = 1; i <= 11; i++) {
      const res = await request(app)
        .post("/api/auth/login")
        .send({ email: "frequent@example.com", password: DEFAULT_PASSWORD });

      expect(res.status).toBe(200);
    }
  });

  test("the 11th failed login returns 429", async () => {
    await createUser({ email: "victim@example.com" });

    const attempt = () =>
      request(app)
        .post("/api/auth/login")
        .send({ email: "victim@example.com", password: "WrongPassword1" });

    for (let i = 1; i <= 10; i++) {
      const res = await attempt();
      expect(res.status).toBe(401);
    }

    const blocked = await attempt();

    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({
      success: false,
      message: "Too many attempts. Please try again in 15 minutes."
    });
    // draft-8 standard headers are sent
    expect(blocked.headers.ratelimit).toBeDefined();
  });
});
