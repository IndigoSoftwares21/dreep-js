import assert from "node:assert/strict";
import { test } from "node:test";
import { API_PATH } from "@/constants/api";
import { REQUEST_TIMEOUT_MS } from "@/constants/defaults";
import { HTTP_METHOD } from "@/constants/http";
import uploadFromUrl from "@/resources/uploadFromUrl";
import type { RequestOptions } from "@/types/request";

const URL_VALUE = "https://example.com/cat.jpg";

const captureRequest = () => {
  const sent: RequestOptions[] = [];
  const request = (async (options: RequestOptions) => {
    sent.push(options);
    return {} as never;
  }) as never;

  return { sent, request };
};

/** The body as it goes over the wire, where undefined fields are dropped. */
const wireBody = (options: RequestOptions | undefined) =>
  JSON.parse(JSON.stringify(options?.body));

test("posts just the link as JSON", async () => {
  const { sent, request } = captureRequest();

  await uploadFromUrl({ request, url: URL_VALUE });

  assert.equal(sent[0]?.method, HTTP_METHOD.POST);
  assert.equal(sent[0]?.path, API_PATH.UPLOAD_FROM_URL);
  assert.deepEqual(wireBody(sent[0]), { url: URL_VALUE });
});

test("accepts a URL object", async () => {
  const { sent, request } = captureRequest();

  await uploadFromUrl({ request, url: new URL(URL_VALUE) });

  assert.equal(wireBody(sent[0]).url, URL_VALUE);
});

test("sends options with the names and types the endpoint reads", async () => {
  const { sent, request } = captureRequest();

  await uploadFromUrl({
    request,
    url: URL_VALUE,
    folder: "pets",
    autoCreateFolders: false,
    transform: { width: 800, format: "webp" },
    autoTag: true,
  });

  assert.deepEqual(wireBody(sent[0]), {
    url: URL_VALUE,
    folder: "pets",
    autoCreateFolders: false,
    width: 800,
    format: "webp",
    autoTag: true,
  });
});

test("sends presetKey as `p`", async () => {
  const { sent, request } = captureRequest();

  await uploadFromUrl({ request, url: URL_VALUE, presetKey: "thumbnail" });

  assert.equal(wireBody(sent[0]).p, "thumbnail");
});

test("waits longer than other JSON requests, since Dreep downloads first", async () => {
  const { sent, request } = captureRequest();

  await uploadFromUrl({ request, url: URL_VALUE });

  assert.ok((sent[0]?.timeoutMs ?? 0) > REQUEST_TIMEOUT_MS);
});
