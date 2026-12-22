import assert from "node:assert/strict";
import test from "node:test";
import { createNum05Login, NUM05_REGISTRY_ID } from "../admin/num05-login.mjs";

const shop = { id: NUM05_REGISTRY_ID, pageUrl: "https://nail.takeshy.work/" };
const env = { NUM05_PROXY_LOGIN_SECRET: "x".repeat(32) };
const operator = { email: "operator@example.com" };
const loginUrl = `https://gemihub.net/auth/parent-login?ticket=${"a".repeat(43)}`;
test("Num05 login is disabled without configuration and rejects other shops before contacting the receiver", async () => {
  const disabled = createNum05Login({ env: {}, fetch: () => assert.fail("must not contact receiver") });
  assert.equal(disabled.configured(), false);
  await assert.rejects(disabled.issue(shop, operator), { status: 503 });
  const enabled = createNum05Login({ env, fetch: () => assert.fail("must not contact receiver") });
  for (const other of [undefined, { ...shop, id: "other" }, { ...shop, pageUrl: "https://evil.example/" }]) await assert.rejects(enabled.issue(other, operator), { status: 404 });
});
test("only the server sends the shared secret and only the fixed login receiver URL is accepted", async () => {
  const integration = createNum05Login({ env, fetch: async (url, options) => {
    assert.equal(url, "https://gemihub.net/api/parent-login/num05");
    assert.equal(options.headers.Authorization, `Bearer ${env.NUM05_PROXY_LOGIN_SECRET}`);
    assert.equal(options.redirect, "error");
    assert.deepEqual(JSON.parse(options.body), { operator: operator.email });
    return Response.json({ loginUrl });
  } });
  assert.deepEqual(await integration.issue(shop, operator), { loginUrl });
  for (const url of ["https://evil.example/auth/parent-login?ticket=" + "a".repeat(43), "https://gemihub.net/auth/google", loginUrl + "&next=https://evil.example/"]) {
    await assert.rejects(createNum05Login({ env, fetch: async () => Response.json({ loginUrl: url }) }).issue(shop, operator));
  }
});
