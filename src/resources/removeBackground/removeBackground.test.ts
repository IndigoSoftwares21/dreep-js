import assert from "node:assert/strict";
import { test } from "node:test";
import { API_PATH } from "@/constants/api";
import removeBackground from "@/resources/removeBackground";
import type { RequestOptions } from "@/types/request";

const CUTOUT = { id: "7fa3d9e0", url: "https://example/7fa3d9e0.png", format: "png" };

test("returns the cutout, not the { asset } wrapper the API sends", async () => {
  const sent: RequestOptions[] = [];
  const request = (async (options: RequestOptions) => {
    sent.push(options);
    return { asset: CUTOUT } as never;
  }) as never;

  const cutout = await removeBackground({ request, file: new Blob(["x"]) });

  assert.equal(sent[0]?.path, API_PATH.BG_REMOVE);
  assert.deepEqual(cutout, CUTOUT);
});

test("sends format when given, and leaves it out otherwise", async () => {
  const sent: RequestOptions[] = [];
  const request = (async (options: RequestOptions) => {
    sent.push(options);
    return { asset: CUTOUT } as never;
  }) as never;

  await removeBackground({ request, file: new Blob(["x"]), format: "webp" });
  await removeBackground({ request, file: new Blob(["x"]) });

  assert.equal(sent[0]?.formData?.get("format"), "webp");
  assert.equal(sent[1]?.formData?.get("format"), null);
});
