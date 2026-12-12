// Auth: register, login, and the protect middleware (via GET /api/auth/me).
//
// NOTE: /register allows 10 requests per IP per 15 min, and Jest gives
// each test file a fresh limiter. Keep the /register calls in this file
// under 10 (currently 5). Users for login tests are created directly.
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const {
  app,
  request,
  DEFAULT_PASSWORD,
  createUser,
  tokenFor,
  auth
} = require("./helpers");

describe("POST /api/auth/register", () => {
  test("creates a user, returns 201 and never returns the password", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Alice",
      email: "  Alice@Example.com ",
      password: "Password123"
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.user).toMatchObject({
      name: "Alice",
      email: "alice@example.com", // trimmed + lowercased
      role: "developer"
    });
    expect(res.body.user.password).toBeUndefined();

    // Stored hashed, not as plain text
    const saved = await User.findOne({ email: "alice@example.com" });
    expect(saved.password).not.toBe("Password123");
    expect(saved.password).toMatch(/^\$2[aby]\$/);
  });

  test("rejects a duplicate email with 409 (case-insensitive)", async () => {
    await createUser({ email: "taken@example.com" });

    const res = await request(app).post("/api/auth/register").send({
      name: "Bob",
      email: "TAKEN@example.com",
      password: "Password123"
    });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  test("rejects missing fields with 400", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "nobody@example.com" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Please provide name, email and password");
  });

  test("rejects a password shorter than 8 characters with 400", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Carol",
      email: "carol@example.com",
      password: "1234567"
    });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Password must be at least 8 characters");
  });

  test("rejects a NoSQL-injection object as the email with 400", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Mallory",
      email: { $ne: null },
      password: "Password123"
    });

    expect(res.status).toBe(400);
    expect(await User.countDocuments()).toBe(0);
  });
});

describe("POST /api/auth/login", () => {
  test("returns 200 and a token that works on /me", async () => {
    const user = await createUser({ email: "dave@example.com" });

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "DAVE@example.com", password: DEFAULT_PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(typeof res.body.token).toBe("string");
    expect(res.body.user.password).toBeUndefined();

    const me = await request(app).get("/api/auth/me").set(auth(res.body.token));
    expect(me.status).toBe(200);
    expect(me.body.user.id).toBe(user._id.toString());
  });

  test("rejects a wrong password with 401", async () => {
    await createUser({ email: "erin@example.com" });

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "erin@example.com", password: "WrongPassword1" });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Invalid email or password");
    expect(res.body.token).toBeUndefined();
  });

  test("rejects an unknown email with the same 401 message", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "ghost@example.com", password: DEFAULT_PASSWORD });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Invalid email or password");
  });

  test("rejects a NoSQL-injection object as the email with 400", async () => {
    await createUser();

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: { $ne: null }, password: DEFAULT_PASSWORD });

    expect(res.status).toBe(400);
    expect(res.body.token).toBeUndefined();
  });
});

describe("GET /api/auth/me (protect middleware)", () => {
  test("returns 401 when the token is missing", async () => {
    const res = await request(app).get("/api/auth/me");

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Not authorized. Token missing.");
  });

  test("returns 401 when the header is not a Bearer token", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Basic abc123");

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Not authorized. Token missing.");
  });

  test("returns 401 for a malformed token", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set(auth("not-a-real-jwt"));

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Not authorized. Invalid or expired token.");
  });

  test("returns 401 for a token signed with a different secret", async () => {
    const user = await createUser();
    const forged = jwt.sign({ id: user._id, role: "admin" }, "some-other-secret-of-32-characters!!");

    const res = await request(app).get("/api/auth/me").set(auth(forged));

    expect(res.status).toBe(401);
  });

  test("returns 401 for an expired token", async () => {
    const user = await createUser();
    const expired = jwt.sign(
      { id: user._id, role: user.role, exp: Math.floor(Date.now() / 1000) - 60 },
      process.env.JWT_SECRET
    );

    const res = await request(app).get("/api/auth/me").set(auth(expired));

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Not authorized. Invalid or expired token.");
  });

  test("returns 401 when the token's user has been deleted", async () => {
    const user = await createUser();
    const token = tokenFor(user);
    await User.deleteOne({ _id: user._id });

    const res = await request(app).get("/api/auth/me").set(auth(token));

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Not authorized. User no longer exists.");
  });
});
