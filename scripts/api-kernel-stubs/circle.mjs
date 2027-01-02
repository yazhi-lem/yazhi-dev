// Test stub for `@/lib/circle/session` + `@/lib/circle/client`.
//
// The real modules are Next request-context code (httpOnly cookies, a gRPC
// client with TS parameter properties Node's strip-only loader cannot read).
// The api-kernel tests never need either: a handler call carries its caller
// explicitly (HandlerInput.caller), which is exactly what the real
// resolveCaller() fills in from currentAccount(). This stub lets the server
// modules (local-port.ts, handlers/http.ts) import cleanly and makes the
// "nobody is signed in" case the default.

let signedIn = null;
let accessToken = null;

/** Make currentAccount() return this account (or null). */
export function __setAccount(account) {
  signedIn = account;
}

/** Make getAccessToken() return this bearer token (or null). */
export function __setAccessToken(token) {
  accessToken = token;
}

export async function getAccessToken() {
  return accessToken;
}

export class CircleCallError extends Error {
  constructor(message, status = 500, grpcCode) {
    super(message);
    this.name = "CircleCallError";
    this.status = status;
    this.grpcCode = grpcCode;
  }
}

export async function currentAccount() {
  return signedIn;
}

export async function writeSession() {}
export async function clearSession() {}
export async function signIn() {
  throw new CircleCallError("Not configured in test stub", 503);
}
export async function createAccountAndSignIn() {
  throw new CircleCallError("Not configured in test stub", 503);
}

/** Same rule as the real sameOrigin(): an absent Origin passes only with Sec-Fetch-Site: same-origin. */
export function sameOrigin(req) {
  const origin = req.headers.get("origin");
  if (!origin) return req.headers.get("sec-fetch-site") === "same-origin";
  try {
    return new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}
