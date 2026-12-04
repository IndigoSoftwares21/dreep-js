import assert from "node:assert/strict";
import { test } from "node:test";
import { API_PATH } from "@/constants/api";
import listTags from "@/resources/listTags";
import type { RequestOptions } from "@/types/request";

test("sends the search as q and returns the tag list", async () => {
  const sent: RequestOptions[] = [];
  const request = (async (options: RequestOptions) => {
    sent.push(options);
    return { tags: [{ name: "sneaker", imageCount: 12 }] } as never;
  }) as never;

  const tags = await listTags({ request, search: "sne" });

  assert.equal(sent[0]?.path, API_PATH.TAGS);
  assert.deepEqual(sent[0]?.query, { q: "sne", limit: undefined });
  assert.deepEqual(tags, [{ name: "sneaker", imageCount: 12 }]);
});
