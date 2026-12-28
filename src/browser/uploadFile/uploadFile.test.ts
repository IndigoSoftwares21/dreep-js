import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import uploadFile from "@/browser/uploadFile";
import { PART_SIZE_BYTES } from "@/constants/browserUpload";
import DreepConnectionError from "@/errors/DreepConnectionError";
import DreepError from "@/errors/DreepError";
import DreepValidationError from "@/errors/DreepValidationError";

const UPLOAD_URL = "https://cdn.test/upload/1";
const LARGE_FILE_BYTES = PART_SIZE_BYTES * 5 + 1;

interface Put { url: string; size: number; contentType: string }
interface Reply { status: number; body?: string; hang?: boolean; networkError?: boolean }

let puts: Put[];
let fetches: { url: string; method: string; body: unknown }[];
let reply: (put: Put, attempt: number) => Reply;

// Sends each body in two halves, so progress events fire partway through.
class FakeXhr {
  status = 0;
  responseText = "";
  upload = { onprogress: null as any, onload: null as any };
  onload: any = null;
  onerror: any = null;
  onabort: any = null;
  #url = "";
  #contentType = "";
  #aborted = false;
  open(_method: string, url: string) { this.#url = url; }
  setRequestHeader(_name: string, value: string) { this.#contentType = value; }
  abort() { this.#aborted = true; this.onabort?.(); }
  send(body: Blob) {
    const put = { url: this.#url, size: body.size, contentType: this.#contentType };
    puts.push(put);
    const result = reply(put, puts.filter(({ url }) => url === put.url).length);
    queueMicrotask(() => {
      if (this.#aborted) return;
      this.upload.onprogress({ loaded: Math.floor(body.size / 2) });
      if (result.hang || this.#aborted) return;
      if (result.networkError) return this.onerror();
      this.upload.onprogress({ loaded: body.size });
      this.upload.onload();
      this.status = result.status;
      this.responseText = result.body ?? "";
      this.onload();
    });
  }
}

const partReply = ({ url }: Put): Reply => {
  const partNumber = Number(/parts\/(\d+)/.exec(url)?.[1]);
  return { status: 200, body: JSON.stringify({ data: { partNumber, etag: `etag-${partNumber}` } }) };
};

const realFetch = globalThis.fetch;

beforeEach(() => {
  puts = [];
  fetches = [];
  reply = () => ({ status: 200 });
  (globalThis as any).XMLHttpRequest = FakeXhr;
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    fetches.push({ url, method: init.method!, body: init.body && JSON.parse(init.body as string) });
    return new Response(JSON.stringify({ data: { uploadId: "a/b" } }), { status: 200 });
  }) as never;
});

afterEach(() => {
  mock.timers.reset();
  globalThis.fetch = realFetch;
  delete (globalThis as any).XMLHttpRequest;
});

// Runs an upload whose retries wait on timers, without the real waiting.
const settleWithTimers = async (upload: Promise<void>) => {
  let isSettled = false;
  const result = upload.then(() => undefined, (error: unknown) => error).finally(() => { isSettled = true; });
  while (!isSettled) {
    await new Promise((resolve) => setImmediate(resolve));
    mock.timers.tick(8_000);
  }
  return result;
};

test("sends a small file in one PUT and reports progress up to 100", async () => {
  const seen: number[] = [];
  const file = new Blob(["0123456789"], { type: "image/png" });

  await uploadFile({ uploadUrl: UPLOAD_URL, file, onProgress: (percent) => seen.push(percent) });

  assert.deepEqual(puts, [{ url: UPLOAD_URL, size: 10, contentType: "image/png" }]);
  assert.deepEqual(seen, [50, 99, 100]);
});

test("handles a 204 reply and an empty file", async () => {
  reply = () => ({ status: 204 });
  const seen: number[] = [];

  await uploadFile({ uploadUrl: UPLOAD_URL, file: new Blob([]), onProgress: (percent) => seen.push(percent) });

  assert.deepEqual(seen, [100]);
});

test("sends a large file in parts and joins them in order", async () => {
  reply = partReply;
  const seen: number[] = [];

  await uploadFile({
    uploadUrl: UPLOAD_URL,
    file: new Blob([new Uint8Array(LARGE_FILE_BYTES)]),
    onProgress: (percent) => seen.push(percent),
  });

  assert.equal(puts.length, 6);
  assert.equal(puts.reduce((total, { size }) => total + size, 0), LARGE_FILE_BYTES);
  assert.ok(puts.every(({ url }) => url.endsWith("?uploadId=a%2Fb")));
  assert.deepEqual(fetches.map(({ url }) => url), [`${UPLOAD_URL}/multipart`, `${UPLOAD_URL}/multipart/complete`]);
  assert.deepEqual(
    (fetches[1]!.body as any).parts.map(({ partNumber }: any) => partNumber),
    [1, 2, 3, 4, 5, 6],
  );
  assert.deepEqual(seen, [...new Set(seen)].sort((a, b) => a - b));
  assert.equal(seen.at(-1), 100);
});

test("retries server and network failures without progress going backwards", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  reply = (_put, attempt) =>
    attempt === 1 ? { status: 503 } : attempt === 2 ? { status: 0, networkError: true } : { status: 200 };
  const seen: number[] = [];

  const error = await settleWithTimers(
    uploadFile({ uploadUrl: UPLOAD_URL, file: new Blob(["0123"]), onProgress: (percent) => seen.push(percent) }),
  );

  assert.equal(error, undefined);
  assert.equal(puts.length, 3);
  assert.deepEqual(seen, [50, 99, 100]);
});

test("does not retry a refused upload, and throws a typed error", async () => {
  reply = () => ({ status: 400, body: JSON.stringify({ message: "This upload has expired" }) });

  await assert.rejects(uploadFile({ uploadUrl: UPLOAD_URL, file: new Blob(["a"]) }), (error) => {
    assert.ok(error instanceof DreepValidationError);
    assert.equal(error.message, "This upload has expired");
    return true;
  });
  assert.equal(puts.length, 1);
});

test("a failed part stops the upload and drops the stored parts", async () => {
  reply = (put) => (put.url.includes("/parts/2?") ? { status: 400 } : partReply(put));

  await assert.rejects(
    uploadFile({ uploadUrl: UPLOAD_URL, file: new Blob([new Uint8Array(LARGE_FILE_BYTES)]) }),
    DreepValidationError,
  );
  assert.equal(fetches.at(-1)!.method, "DELETE");
  assert.ok(!fetches.some(({ url }) => url.endsWith("/complete")));
});

test("cancelling stops the upload without a retry", async () => {
  reply = () => ({ status: 200, hang: true });
  const controller = new AbortController();

  await assert.rejects(
    uploadFile({
      uploadUrl: UPLOAD_URL,
      file: new Blob(["0123"]),
      signal: controller.signal,
      onProgress: () => controller.abort(),
    }),
    DreepConnectionError,
  );
  assert.equal(puts.length, 1);
});

test("gives up on a stalled connection after its retries", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  reply = () => ({ status: 200, hang: true });

  const error = await settleWithTimers(uploadFile({ uploadUrl: UPLOAD_URL, file: new Blob(["0123"]) }));

  assert.ok(error instanceof DreepConnectionError);
  assert.match(error.message, /stalled/);
  assert.equal(puts.length, 4);
});

test("explains a missing uploadUrl and a non-browser runtime", async () => {
  const file = new Blob(["a"]);
  await assert.rejects(uploadFile({ uploadUrl: "", file }), DreepError);
  delete (globalThis as any).XMLHttpRequest;
  await assert.rejects(uploadFile({ uploadUrl: UPLOAD_URL, file }), /only works in a browser/);
});
