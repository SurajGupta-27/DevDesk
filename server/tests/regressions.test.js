// Regression tests: one per bug that was fixed, so it cannot come back.
const Task = require("../models/Task");
const User = require("../models/User");
const {
  app,
  request,
  auth,
  createUserWithToken,
  createProject,
  createTask
} = require("./helpers");

let token;

beforeEach(async () => {
  ({ token } = await createUserWithToken());
});

describe("Bug 3: malformed JSON returns 400, not 500 (0490f50)", () => {
  test("a broken JSON body gets 400 and a fixed message", async () => {
    const res = await request(app)
      .post("/api/projects")
      .set(auth(token))
      .set("Content-Type", "application/json")
      .send('{"name": "oops",');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      success: false,
      message: "Malformed JSON in request body"
    });
  });
});

describe("Bug 4: missing body returns 400, not 500 (4057dea)", () => {
  test("POST /api/projects with no body", async () => {
    const res = await request(app).post("/api/projects").set(auth(token));

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Project name and description are required");
  });

  test("POST /api/auth/login with no body", async () => {
    const res = await request(app).post("/api/auth/login");

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Please provide email and password");
  });
});

describe("Bug 1: an empty task description is allowed (06f719d)", () => {
  test("POST with description '' returns 201", async () => {
    const project = await createProject(token);

    const res = await request(app)
      .post(`/api/tasks/${project._id}`)
      .set(auth(token))
      .send({ title: "No description", description: "" });

    expect(res.status).toBe(201);
    expect(res.body.task.description).toBe("");
  });
});

describe("Bug 2: deleting a project deletes its tasks (69d98e9)", () => {
  test("no orphan tasks are left, and other projects' tasks survive", async () => {
    const doomed = await createProject(token, { name: "Doomed" });
    const kept = await createProject(token, { name: "Kept" });
    await createTask(token, doomed._id, { title: "Doomed one" });
    await createTask(token, doomed._id, { title: "Doomed two" });
    await createTask(token, kept._id, { title: "Survivor" });

    const res = await request(app).delete(`/api/projects/${doomed._id}`).set(auth(token));
    expect(res.status).toBe(200);

    expect(await Task.countDocuments({ project: doomed._id })).toBe(0);
    const remaining = await Task.find({ project: kept._id });
    expect(remaining.map((t) => t.title)).toEqual(["Survivor"]);
  });
});

describe("ReDoS in email validation (9e82349)", () => {
  // The old regex took ~1.7 s on a 40 KB email. 100 KB makes the
  // contrast bigger; 1 s is generous so slow machines don't flake.
  const hugeEmail = "a@" + "a".repeat(100000);

  test("register rejects a 100 KB email with 400 in under 1 s", async () => {
    const start = Date.now();

    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "Attacker", email: hugeEmail, password: "Password123" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Please enter a valid email address");
    expect(Date.now() - start).toBeLessThan(1000);
  });

  test("the User email regex itself is fast on a 100 KB malicious input", async () => {
    // Bypasses the 254-char length guard, so this checks the regex fix
    const user = new User({ name: "Attacker", email: hugeEmail, password: "Password123" });

    const start = Date.now();
    const error = await user.validate().catch((err) => err);
    const elapsed = Date.now() - start;

    expect(error.errors.email.kind).toBe("regexp");
    expect(elapsed).toBeLessThan(1000);
  });

  test("the regex still accepts a normal email", async () => {
    const user = new User({ name: "Normal", email: "first.last@mail.example.co.uk", password: "Password123" });

    await expect(user.validate()).resolves.toBeUndefined();
  });
});
