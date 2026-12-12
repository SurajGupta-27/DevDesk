// Cross-user access (IDOR): user B must get 404 on every route that
// touches user A's project or tasks, and A's data must stay unchanged.
// 404 (not 403) so B cannot even tell that the IDs exist.
const Project = require("../models/Project");
const Task = require("../models/Task");
const {
  app,
  request,
  auth,
  createUserWithToken,
  createProject,
  createTask
} = require("./helpers");

let tokenA;
let tokenB;
let projectA;
let taskA;

beforeEach(async () => {
  ({ token: tokenA } = await createUserWithToken());
  ({ token: tokenB } = await createUserWithToken());

  projectA = await createProject(tokenA, { name: "A's project", description: "Private" });
  taskA = await createTask(tokenA, projectA._id, { title: "A's task" });
});

describe("User B cannot reach user A's data", () => {
  // [label, method, path builder, body]
  // Every row needs all 4 values: with fewer, Jest passes its `done`
  // callback as the missing argument and waits for it to be called.
  const routes = [
    ["GET project", "get", () => `/api/projects/${projectA._id}`, null],
    ["PUT project", "put", () => `/api/projects/${projectA._id}`, { name: "Hacked" }],
    ["DELETE project", "delete", () => `/api/projects/${projectA._id}`, null],
    ["GET project tasks", "get", () => `/api/tasks/${projectA._id}`, null],
    ["POST task into project", "post", () => `/api/tasks/${projectA._id}`, { title: "Injected" }],
    ["GET task", "get", () => `/api/tasks/${projectA._id}/${taskA._id}`, null],
    ["PUT task", "put", () => `/api/tasks/${projectA._id}/${taskA._id}`, { title: "Hacked" }],
    ["DELETE task", "delete", () => `/api/tasks/${projectA._id}/${taskA._id}`, null]
  ];

  test.each(routes)("%s returns 404", async (_label, method, path, body) => {
    let req = request(app)[method](path()).set(auth(tokenB));
    if (body) req = req.send(body);

    const res = await req;

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Project not found");
  });

  test("GET /api/projects for B does not include A's project", async () => {
    const res = await request(app).get("/api/projects").set(auth(tokenB));

    expect(res.status).toBe(200);
    expect(res.body.count).toBe(0);
  });

  test("GET /api/tasks for B does not include A's tasks", async () => {
    const res = await request(app).get("/api/tasks").set(auth(tokenB));

    expect(res.status).toBe(200);
    expect(res.body.count).toBe(0);
  });

  test("after every attempt by B, A's project and task are unchanged", async () => {
    for (const [, method, path, body] of routes) {
      let req = request(app)[method](path()).set(auth(tokenB));
      if (body) req = req.send(body);
      await req;
    }

    const project = await Project.findById(projectA._id);
    const tasks = await Task.find({ project: projectA._id });

    expect(project.name).toBe("A's project");
    expect(tasks).toHaveLength(1);
    expect(tasks[0].title).toBe("A's task");
  });

  test("A can still use their own project and task normally", async () => {
    const res = await request(app)
      .get(`/api/tasks/${projectA._id}/${taskA._id}`)
      .set(auth(tokenA));

    expect(res.status).toBe(200);
  });
});
