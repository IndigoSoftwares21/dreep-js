import assert from "node:assert/strict";
import { test } from "node:test";
import { API_PATH, BODY_FIELD } from "@/constants/api";
import tagImage from "@/resources/tagImage";
import type { RequestOptions } from "@/types/request";

const RESULT = { tags: [{ name: "sneaker", confidence: 98.2 }], cached: false };

test("posts the image to the tagging endpoint with minConfidence as a field", async () => {
  const sent: RequestOptions[] = [];
  const request = (async (options: RequestOptions) => {
    sent.push(options);
    return RESULT as never;
  }) as never;

  const result = await tagImage({ request, file: new Blob(["x"]), minConfidence: 80 });

  assert.equal(sent[0]?.path, API_PATH.IMAGE_TAGGING);
  assert.equal(sent[0]?.formData?.get(BODY_FIELD.MIN_CONFIDENCE), "80");
  assert.deepEqual(result, RESULT);
});
