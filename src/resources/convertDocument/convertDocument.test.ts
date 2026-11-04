import assert from "node:assert/strict";
import { test } from "node:test";
import { API_PATH, BODY_FIELD, QUERY_PARAM } from "@/constants/api";
import { HTTP_METHOD } from "@/constants/http";
import convertDocument from "@/resources/convertDocument";
import type { RequestOptions } from "@/types/request";

const CONVERTED = { id: "5c1d8a72", url: "https://example/5c1d8a72.pdf", status: "ready" };

/** Captures what the resource asked for, and answers like the API does. */
const captureRequest = () => {
  const sent: RequestOptions[] = [];
  const request = (async (options: RequestOptions) => {
    sent.push(options);
    return { asset: CONVERTED } as never;
  }) as never;

  return { sent, request };
};

test("posts multipart to the convert endpoint", async () => {
  const { sent, request } = captureRequest();

  await convertDocument({ request, file: new Blob(["x"]), filename: "contract.docx", format: "pdf" });

  assert.equal(sent[0]?.method, HTTP_METHOD.POST);
  assert.equal(sent[0]?.path, API_PATH.CONVERT);
  assert.equal(sent[0]?.formData?.get(QUERY_PARAM.FORMAT), "pdf");
});

test("sends page, key and folder fields only when given", async () => {
  const { sent, request } = captureRequest();

  await convertDocument({ request, file: new Blob(["x"]), format: "png", page: 2, folder: "previews" });

  assert.equal(sent[0]?.formData?.get(QUERY_PARAM.PAGE), "2");
  assert.equal(sent[0]?.formData?.get(BODY_FIELD.FOLDER), "previews");
  assert.equal(sent[0]?.formData?.get(BODY_FIELD.KEY), null);
  assert.equal(sent[0]?.formData?.get(BODY_FIELD.FOLDER_ID), null);
});

test("returns the converted asset, not the { asset } wrapper", async () => {
  const { request } = captureRequest();

  const converted = await convertDocument({ request, file: new Blob(["x"]), format: "pdf" });

  assert.deepEqual(converted, CONVERTED);
});
