import assert from "node:assert/strict";
import { test } from "node:test";
import { buildApiPath } from "@/constants/api";
import { HTTP_METHOD } from "@/constants/http";
import setMediaTags from "@/resources/setMediaTags";
import type { RequestOptions } from "@/types/request";

const SAVED = [{ name: "red shoe", confidence: null, source: "manual" }];

test("PUTs the full list and returns the saved tags, not the { tags } wrapper", async () => {
  const sent: RequestOptions[] = [];
  const request = (async (options: RequestOptions) => {
    sent.push(options);
    return { tags: SAVED } as never;
  }) as never;

  const tags = await setMediaTags({ request, id: "7fa3d9e0", tags: ["Red Shoe"] });

  assert.equal(sent[0]?.method, HTTP_METHOD.PUT);
  assert.equal(sent[0]?.path, buildApiPath.mediaTags("7fa3d9e0"));
  assert.deepEqual(sent[0]?.body, { tags: ["Red Shoe"] });
  assert.deepEqual(tags, SAVED);
});
