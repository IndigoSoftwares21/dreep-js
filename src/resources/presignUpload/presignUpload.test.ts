import assert from "node:assert/strict";
import { test } from "node:test";
import presignUpload from "@/resources/presignUpload";
import type { RequestOptions } from "@/types/request";

const capture = () => {
  const sent: RequestOptions[] = [];
  const request = (async (options: RequestOptions) => {
    sent.push(options);
    return { id: "a1", uploadUrl: "https://example/upload/a1" } as never;
  }) as never;
  return { sent, request };
};

test("sends autoCreateFolders as the string the API expects", async () => {
  const { sent, request } = capture();

  await presignUpload({ request, contentType: "image/jpeg", sizeBytes: 10, filename: "a.jpg", autoCreateFolders: false });

  assert.equal((sent[0]?.body as Record<string, unknown>).autoCreateFolders, "false");
});

test("leaves autoCreateFolders out when it isn't set", async () => {
  const { sent, request } = capture();

  await presignUpload({ request, contentType: "image/jpeg", sizeBytes: 10, filename: "a.jpg" });

  assert.equal((sent[0]?.body as Record<string, unknown>).autoCreateFolders, undefined);
});
