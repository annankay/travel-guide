import { expect, test, vi } from "vitest";

const save = vi.hoisted(() => vi.fn());
vi.mock("../src/lib/save-empty-search", () => ({ saveEmptySearch: save }));
vi.mock("../src/lib/empty-search", () => ({ readEmptySearch: (value: unknown) => value }));
import { POST } from "../src/app/api/empty-search/route";

const send = (headers: Record<string, string>, body = "{}") =>
  POST(new Request("http://localhost/api/empty-search", { method: "POST", headers, body }));

test("only this site's own pages can save an empty search", async () => {
  expect((await send({ "sec-fetch-site": "same-origin" })).status).toBe(204);
  expect((await send({})).status).toBe(204); // Older browsers don't say.
  expect(save).toHaveBeenCalledTimes(2);
  expect((await send({ "sec-fetch-site": "cross-site" })).status).toBe(400);
  expect((await send({ "content-length": "50000000" })).status).toBe(400);
  expect(save).toHaveBeenCalledTimes(2);
});
