/** The Circle client must reach yazhi-api over a real gRPC connection. A wrong
    lookup in the loaded proto once failed every sign-in before any call was
    made, and only a client built against a listening server shows that. */

import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
import * as grpc from "@grpc/grpc-js";
import ts from "typescript";

// Not loaded through api-kernel.hooks.mjs, which swaps this client for a stub.
const EMPTY = new URL("../node_modules/server-only/empty.js", import.meta.url).href;
const CLIENT = new URL("../src/lib/circle/client.ts", import.meta.url).href;

// `server-only` exists to fail outside a server bundle, so it becomes empty.
// The client goes through TypeScript because Node cannot strip its constructor
// parameter properties, and to CommonJS because Node, unlike the bundler, does
// not expose protobufjs's functions on a namespace import.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier !== "server-only") return nextResolve(specifier, context);
    return { url: EMPTY, format: "commonjs", shortCircuit: true };
  },
  load(url, context, nextLoad) {
    if (url !== CLIENT) return nextLoad(url, context);
    const { outputText } = ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    });
    return { format: "commonjs", source: outputText, shortCircuit: true };
  },
});

const calls = [];
const raw = (bytes) => bytes;

/** A method that records the call and refuses it with `code`. */
function refusing(path, code) {
  return {
    definition: {
      path,
      requestStream: false,
      responseStream: false,
      requestSerialize: raw,
      requestDeserialize: raw,
      responseSerialize: raw,
      responseDeserialize: raw,
    },
    handler: (_call, callback) => {
      calls.push(path);
      callback({ code, details: "refused by the test server" });
    },
  };
}

const SIGN_IN = "/yazhi.circle.v1.YazhiCircle/SignIn";
const CREATE = "/yazhi.circle.v1.YazhiCircleProvisioning/CreateCircleAccount";

const server = new grpc.Server();
let client;

before(async () => {
  const signIn = refusing(SIGN_IN, grpc.status.UNAUTHENTICATED);
  const create = refusing(CREATE, grpc.status.ALREADY_EXISTS);
  server.addService({ SignIn: signIn.definition }, { SignIn: signIn.handler });
  server.addService({ CreateCircleAccount: create.definition }, { CreateCircleAccount: create.handler });
  const port = await new Promise((resolve, reject) =>
    server.bindAsync("127.0.0.1:0", grpc.ServerCredentials.createInsecure(), (err, bound) =>
      err ? reject(err) : resolve(bound)
    )
  );
  // The client reads its configuration once, at import.
  process.env.YAZHI_GRPC_TARGET = `127.0.0.1:${port}`;
  process.env.YAZHI_GRPC_TLS = "";
  process.env.YAZHI_CIRCLE_APP_KEY = "test-app-key";
  client = await import(CLIENT);
});

after(() => server.forceShutdown());

test("signIn reaches YazhiCircle and reports a refused password", async () => {
  await assert.rejects(client.signIn("dev@example.com", "not-the-password"), {
    name: "CircleCallError",
    status: 401,
  });
  assert.ok(calls.includes(SIGN_IN), "SignIn never reached the server");
});

test("sign-up reaches YazhiCircleProvisioning and reports a taken email", async () => {
  await assert.rejects(
    client.createAccountAndSignIn({ email: "dev@example.com", password: "long-enough-pw", fullName: "Dev" }),
    { name: "CircleCallError", status: 409 }
  );
  assert.ok(calls.includes(CREATE), "CreateCircleAccount never reached the server");
});
