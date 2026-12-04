import assert from "node:assert/strict";
import { test } from "node:test";
import findSimilarMedia from "@/resources/findSimilarMedia";
import type { RequestOptions } from "@/types/request";

test("asks for images similar to the given one", async () => {
  const sent: RequestOptions[] = [];
  const request = (async (options: RequestOptions) => {
    sent.push(options);
    return { assets: [] } as never;
  }) as never;

  const results = await findSimilarMedia({ request, id: "img_1", limit: 8 });

  assert.equal(sent[0]?.path, "/media/img_1/similar");
  assert.deepEqual(sent[0]?.query, { limit: 8, minScore: undefined });
  assert.deepEqual(results, []);
});
