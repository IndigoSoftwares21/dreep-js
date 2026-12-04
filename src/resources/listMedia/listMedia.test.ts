import assert from "node:assert/strict";
import { test } from "node:test";
import { TAG_MATCH } from "@/constants/tags";
import listMedia from "@/resources/listMedia";
import type { RequestOptions } from "@/types/request";

const capture = () => {
  const sent: RequestOptions[] = [];
  const request = (async (options: RequestOptions) => {
    sent.push(options);
    return { assets: [], pagination: { page: 1, limit: 20, total: 0 } } as never;
  }) as never;
  return { sent, request };
};

test("sends tags as one comma-separated value with the match mode", async () => {
  const { sent, request } = capture();

  await listMedia({ request, tags: ["dog", "beach"], match: TAG_MATCH.ANY });

  assert.equal(sent[0]?.query?.tags, "dog,beach");
  assert.equal(sent[0]?.query?.match, "any");
});

test("leaves tags out when the list is empty", async () => {
  const { sent, request } = capture();

  await listMedia({ request, tags: [] });

  assert.equal(sent[0]?.query?.tags, undefined);
});
