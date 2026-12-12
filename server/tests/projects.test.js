// Projects: full CRUD for the owner, plus validation errors.
const mongoose = require("mongoose");
const {
  app,
  request,
  auth,
  createUserWithToken,
  createProject
} = require("./helpers");

let user;
let token;

beforeEach(async () => {
  ({ user, token } = await createUserWithToken());
});

describe("Projects CRUD", () => {
  test("POST creates a project with trimmed fields and status 'planning'", async () => {
    const res = await request(app)
      .post("/api/projects")
      .set(auth(token))
      .send({ name: "  Website  ", description: "  Company site  " });

    expect(res.status).toBe(201);
    expect(res.body.project).toMatchObject({
      name: "Website",
      description: "Company site",
      status: "planning",
      owner: user._id.toString()
    });
  });

  test("POST accepts an explicit valid status", async () => {
    const res = await request(app)
      .post("/api/projects")
      .set(auth(token))
      .send({ name: "Mobile App", description: "iOS + Android", status: "active" });

    expect(res.status).toBe(201);
    expect(res.body.project.status).toBe("active");
  });

  test("GET / lists only the user's projects with a count", async () => {
    await createProject(token, { name: "First" });
    await createProject(token, { name: "Second" });

    const res = await request(app).get("/api/projects").set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body.count).toBe(2);
    expect(res.body.projects.map((p) => p.name).sort()).toEqual(["First", "Second"]);
  });

  test("GET / returns an empty list for a new user", async () => {
    const res = await request(app).get("/api/projects").set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body.count).toBe(0);
    expect(res.body.projects).toEqual([]);
  });

  test("GET /:id returns one project", async () => {
    const project = await createProject(token);

    const res = await request(app).get(`/api/projects/${project._id}`).set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body.project._id).toBe(project._id);
  });

  test("PUT /:id updates only the fields sent", async () => {
    const project = await createProject(token, { name: "Old name", description: "Keep me" });

    const res = await request(app)
      .put(`/api/projects/${project._id}`)
      .set(auth(token))
      .send({ name: "New name", status: "completed" });

    expect(res.status).toBe(200);
    expect(res.body.project).toMatchObject({
      name: "New name",
      description: "Keep me",
      status: "completed"
    });
  });

  test("DELETE /:id removes the project", async () => {
    const project = await createProject(token);

    const res = await request(app).delete(`/api/projects/${project._id}`).set(auth(token));
    expect(res.status).toBe(200);

    const after = await request(app).get(`/api/projects/${project._id}`).set(auth(token));
    expect(after.status).toBe(404);
  });

  test("all project routes require a token", async () => {
    const res = await request(app).get("/api/projects");
    expect(res.status).toBe(401);
  });
});

describe("Projects validation (400)", () => {
  test.each([
    ["missing name", { description: "No name" }],
    ["missing description", { name: "No description" }],
    ["whitespace-only name", { name: "   ", description: "x" }],
    ["non-string name", { name: 123, description: "x" }]
  ])("POST rejects %s", async (_label, body) => {
    const res = await request(app).post("/api/projects").set(auth(token)).send(body);

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Project name and description are required");
  });

  test("POST rejects an invalid status", async () => {
    const res = await request(app)
      .post("/api/projects")
      .set(auth(token))
      .send({ name: "Project", description: "x", status: "done" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Invalid project status");
  });

  test("POST rejects a name shorter than 3 characters (schema rule)", async () => {
    const res = await request(app)
      .post("/api/projects")
      .set(auth(token))
      .send({ name: "ab", description: "x" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Name must be at least 3 characters");
  });

  test("PUT rejects an empty update", async () => {
    const project = await createProject(token);

    const res = await request(app).put(`/api/projects/${project._id}`).set(auth(token)).send({});

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Provide at least one field to update");
  });

  test("PUT rejects an invalid status", async () => {
    const project = await createProject(token);

    const res = await request(app)
      .put(`/api/projects/${project._id}`)
      .set(auth(token))
      .send({ status: "finished" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Invalid status");
  });

  test("PUT rejects a name that is too short", async () => {
    const project = await createProject(token);

    const res = await request(app)
      .put(`/api/projects/${project._id}`)
      .set(auth(token))
      .send({ name: "x" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Name must be at least 3 characters");
  });

  test.each([
    ["GET", "get"],
    ["PUT", "put"],
    ["DELETE", "delete"]
  ])("%s with an invalid ObjectId returns 400", async (_label, method) => {
    const res = await request(app)
      [method]("/api/projects/not-an-id")
      .set(auth(token))
      .send({ name: "Valid name" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Invalid project ID");
  });

  test("GET with a valid but unknown ObjectId returns 404", async () => {
    const unknownId = new mongoose.Types.ObjectId();

    const res = await request(app).get(`/api/projects/${unknownId}`).set(auth(token));

    expect(res.status).toBe(404);
  });
});
