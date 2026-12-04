import assert from "node:assert/strict";
import { test } from "node:test";
import { API_PATH } from "@/constants/api";
import searchMedia from "@/resources/searchMedia";
import type { RequestOptions } from "@/types/request";

test("sends the query as q and returns results with numeric sizes", async () => {
  const sent: RequestOptions[] = [];
  const request = (async (options: RequestOptions) => {
    sent.push(options);
    return { assets: [{ id: "a1", sizeBytes: "2048", score: 0.31, tags: [] }] } as never;
  }) as never;

  const results = await searchMedia({ request, query: "dog on a beach", minScore: 0.2 });

  assert.equal(sent[0]?.path, API_PATH.MEDIA_SEARCH);
  assert.deepEqual(sent[0]?.query, { q: "dog on a beach", limit: undefined, minScore: 0.2 });
  assert.equal(results[0]?.sizeBytes, 2048);
  assert.equal(results[0]?.score, 0.31);
});
