// Tasks: full CRUD inside a project, GET /api/tasks, plus validation errors.
const mongoose = require("mongoose");
const {
  app,
  request,
  auth,
  createUserWithToken,
  createProject,
  createTask
} = require("./helpers");

let user;
let token;
let project;

beforeEach(async () => {
  ({ user, token } = await createUserWithToken());
  project = await createProject(token);
});

describe("Tasks CRUD", () => {
  test("POST creates a task with defaults todo / medium / no due date", async () => {
    const res = await request(app)
      .post(`/api/tasks/${project._id}`)
      .set(auth(token))
      .send({ title: "  Write tests  " });

    expect(res.status).toBe(201);
    expect(res.body.task).toMatchObject({
      title: "Write tests",
      description: "",
      status: "todo",
      priority: "medium",
      dueDate: null,
      project: project._id,
      createdBy: user._id.toString()
    });
  });

  test("POST accepts every optional field", async () => {
    const res = await request(app)
      .post(`/api/tasks/${project._id}`)
      .set(auth(token))
      .send({
        title: "Ship it",
        description: "Release v1",
        status: "in-progress",
        priority: "high",
        dueDate: "2027-01-31"
      });

    expect(res.status).toBe(201);
    expect(res.body.task).toMatchObject({
      description: "Release v1",
      status: "in-progress",
      priority: "high"
    });
    expect(res.body.task.dueDate).toBe(new Date("2027-01-31").toISOString());
  });

  test("GET /:projectId lists the project's tasks", async () => {
    await createTask(token, project._id, { title: "Task one" });
    await createTask(token, project._id, { title: "Task two" });

    const res = await request(app).get(`/api/tasks/${project._id}`).set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body.count).toBe(2);
    expect(res.body.tasks.map((t) => t.title).sort()).toEqual(["Task one", "Task two"]);
  });

  test("GET / returns tasks from all of the user's projects", async () => {
    const second = await createProject(token, { name: "Second project" });
    await createTask(token, project._id, { title: "In first" });
    await createTask(token, second._id, { title: "In second" });

    const res = await request(app).get("/api/tasks").set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body.count).toBe(2);
  });

  test("GET /:projectId/:taskId returns one task", async () => {
    const task = await createTask(token, project._id);

    const res = await request(app)
      .get(`/api/tasks/${project._id}/${task._id}`)
      .set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body.task._id).toBe(task._id);
  });

  test("PUT updates only the allowed fields sent", async () => {
    const task = await createTask(token, project._id, { title: "Original" });

    const res = await request(app)
      .put(`/api/tasks/${project._id}/${task._id}`)
      .set(auth(token))
      .send({ status: "completed", priority: "low" });

    expect(res.status).toBe(200);
    expect(res.body.task).toMatchObject({
      title: "Original",
      status: "completed",
      priority: "low"
    });
  });

  test("PUT ignores fields that are not allowed (e.g. project, createdBy)", async () => {
    const task = await createTask(token, project._id);
    const otherId = new mongoose.Types.ObjectId().toString();

    const res = await request(app)
      .put(`/api/tasks/${project._id}/${task._id}`)
      .set(auth(token))
      .send({ title: "Renamed", project: otherId, createdBy: otherId });

    expect(res.status).toBe(200);
    expect(res.body.task.project).toBe(project._id);
    expect(res.body.task.createdBy).toBe(user._id.toString());
  });

  test("DELETE removes the task", async () => {
    const task = await createTask(token, project._id);

    const res = await request(app)
      .delete(`/api/tasks/${project._id}/${task._id}`)
      .set(auth(token));
    expect(res.status).toBe(200);

    const after = await request(app)
      .get(`/api/tasks/${project._id}/${task._id}`)
      .set(auth(token));
    expect(after.status).toBe(404);
  });

  test("a task cannot be reached through another project of the same user", async () => {
    const other = await createProject(token, { name: "Other project" });
    const task = await createTask(token, project._id);

    const res = await request(app)
      .get(`/api/tasks/${other._id}/${task._id}`)
      .set(auth(token));

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Task not found");
  });

  test("all task routes require a token", async () => {
    const res = await request(app).get("/api/tasks");
    expect(res.status).toBe(401);
  });
});

describe("Tasks validation (400)", () => {
  test.each([
    ["missing title", {}, "Task title is required"],
    ["whitespace-only title", { title: "   " }, "Task title is required"],
    ["non-string title", { title: 42 }, "Task title is required"],
    ["non-string description", { title: "Valid", description: 5 }, "Description must be a string"],
    ["invalid status", { title: "Valid", status: "done" }, "Invalid task status"],
    ["invalid priority", { title: "Valid", priority: "urgent" }, "Invalid task priority"],
    ["unparseable due date", { title: "Valid", dueDate: "not-a-date" }, "Invalid due date"],
    ["non-string due date", { title: "Valid", dueDate: 12345 }, "Invalid due date"]
  ])("POST rejects %s", async (_label, body, message) => {
    const res = await request(app)
      .post(`/api/tasks/${project._id}`)
      .set(auth(token))
      .send(body);

    expect(res.status).toBe(400);
    expect(res.body.message).toBe(message);
  });

  test("POST rejects a title shorter than 3 characters (schema rule)", async () => {
    const res = await request(app)
      .post(`/api/tasks/${project._id}`)
      .set(auth(token))
      .send({ title: "ab" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Title must be at least 3 characters");
  });

  test("POST rejects an invalid project ID", async () => {
    const res = await request(app)
      .post("/api/tasks/not-an-id")
      .set(auth(token))
      .send({ title: "Valid" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Invalid project ID");
  });

  test("POST to a valid but unknown project returns 404", async () => {
    const res = await request(app)
      .post(`/api/tasks/${new mongoose.Types.ObjectId()}`)
      .set(auth(token))
      .send({ title: "Valid" });

    expect(res.status).toBe(404);
  });

  test("PUT rejects an update with no allowed fields", async () => {
    const task = await createTask(token, project._id);

    const res = await request(app)
      .put(`/api/tasks/${project._id}/${task._id}`)
      .set(auth(token))
      .send({ createdBy: "someone" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("No valid fields provided for update");
  });

  test.each([
    ["invalid status", { status: "done" }, "Invalid status"],
    ["invalid priority", { priority: "urgent" }, "Invalid priority"],
    ["title too short", { title: "x" }, "Title must be at least 3 characters"],
    ["unparseable due date", { dueDate: "not-a-date" }, "Invalid value for dueDate"]
  ])("PUT rejects %s", async (_label, body, message) => {
    const task = await createTask(token, project._id);

    const res = await request(app)
      .put(`/api/tasks/${project._id}/${task._id}`)
      .set(auth(token))
      .send(body);

    expect(res.status).toBe(400);
    expect(res.body.message).toBe(message);
  });

  test.each(["get", "put", "delete"])(
    "%s with an invalid task ID returns 400",
    async (method) => {
      const res = await request(app)
        [method](`/api/tasks/${project._id}/not-an-id`)
        .set(auth(token))
        .send({ title: "Valid" });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe("Invalid project or task ID");
    }
  );
});
