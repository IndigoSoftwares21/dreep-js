```
 ██████╗ ██████╗ ███████╗███████╗██████╗
 ██╔══██╗██╔══██╗██╔════╝██╔════╝██╔══██╗
 ██║  ██║██████╔╝█████╗  █████╗  ██████╔╝
 ██║  ██║██╔══██╗██╔══╝  ██╔══╝  ██╔═══╝
 ██████╔╝██║  ██║███████╗███████╗██║
 ╚═════╝ ╚═╝  ╚═╝╚══════╝╚══════╝╚═╝

 media storage · transforms · ocr · background removal · image tags

 $ npm install dreep
```

# dreep

The official Node.js SDK for [Dreep](https://dreep.cloud) — media storage, image and video transformation, document conversion, OCR, background removal and image tagging.

- **Zero dependencies.** Built on native `fetch` and `node:crypto`.
- **Fully typed.** Written in TypeScript, ships `.d.ts` — every transform parameter is autocompleted and checked.
- **ESM and CommonJS.** `import` and `require` both work.

```bash
npm install dreep
```

Requires Node.js 18 or later.

## Quickstart

```ts
import { Dreep } from "dreep";

const dreep = new Dreep({ apiKey: process.env.DREEP_API_KEY });

// Upload a file, resized and converted on the way in
const asset = await dreep.upload({
  file: fs.createReadStream("hero.jpg"),
  folder: "marketing/2026",
  transform: { width: 1200, format: "webp" },
});

console.log(asset.url);
// https://cdn.dreep.cloud/api/v1/fetch/2f928a3f-1d2a-4a2b

// Build a transformed URL for the same asset — no network call
dreep.url(asset, { width: 400, format: "webp" });
// https://cdn.dreep.cloud/api/v1/fetch/2f928a3f-1d2a-4a2b?width=400&format=webp
```

## Authentication

Create an API key in the **API Keys** page of your Dreep dashboard.

```ts
const dreep = new Dreep({
  apiKey: process.env.DREEP_API_KEY, // required — "drp_live_…"
  signingSecret: process.env.DREEP_SIGNING_SECRET, // optional — only for signedUrl() and signedBucketUrl()
});
```

> **Your API key is a full-project credential. Keep it server-side.**
> It must never appear in browser or mobile app code. To upload from a browser,
> use the [presigned upload](#browser-and-large-file-uploads-presigned) flow, where your
> backend hands the client a short-lived URL and the key never leaves your server.
> The SDK throws on construction if it detects a browser environment. Only `uploadFile()`
> from `dreep/browser` is meant to run in a page, and it never needs the key.

## Uploading

### Direct upload

The file streams through the Dreep API. Simplest option, good up to a few hundred MB.

```ts
const asset = await dreep.upload({
  file: fs.createReadStream("hero.jpg"),
  folder: "marketing/2026",
});
```

`file` accepts a `Buffer`, a `Readable` stream, a `Blob`, or a `File`. Pass `filename`
explicitly when the source doesn't carry one:

```ts
const asset = await dreep.upload({ file: buffer, filename: "hero.jpg" });
```

Every upload resolves to the stored asset:

```ts
{
  id: "2f928a3f-1d2a-4a2b",
  url: "https://cdn.dreep.cloud/api/v1/fetch/2f928a3f-1d2a-4a2b",
  originalFilename: "hero.jpg",
  mimetype: "image/webp",
  format: "webp",          // images only
  width: 1200,             // images only
  height: 800,             // images only
  sizeBytes: 245000,
  status: "ready",
  folderId: "78b52933-…",
  projectId: "3ca76fa8-…",
  createdAt: "2026-08-16T18:53:29.000Z",
}
```

**Choosing a destination.** Three mutually exclusive options — omit all three and the
asset lands in the project's default folder:

```ts
{
  folder: "avatars/2024/q1";
} // slug path; missing folders are created
{
  key: "avatars/2024/q1/me.webp";
} // S3-style key; last segment is the filename
{
  folderId: "78b52933-…";
} // UUID of an existing folder
```

Pass `autoCreateFolders: false` to require that the path already exists — an unknown
path then throws `DreepNotFoundError` instead of creating the folders.

**Transforming on upload.** Anything in `transform` is applied _before_ storage, so the
transformed result is what gets stored and returned — the original is not kept:

```ts
const asset = await dreep.upload({
  file,
  transform: { width: 800, format: "webp", quality: 80 },
});

asset.width; // 800
asset.format; // "webp"

// or apply a saved preset
const thumb = await dreep.upload({ file, presetKey: "thumbnail" });
```

This counts against your plan's monthly transformation quota.

### Upload an image from a link

Dreep downloads the image and stores it, so the bytes never pass through your server:

```ts
const asset = await dreep.uploadFromUrl({
  url: "https://example.com/cat.jpg",
  folder: "pets",
  transform: { width: 800, format: "webp" },
});
```

The link has to be public and point straight at an image of up to 25 MB and 100 megapixels.
It takes the same `folder`, `key`, `folderId`, `transform`, `presetKey`, `autoTag` and
`autoIndex` options as `upload()`.

### Browser and large file uploads (presigned)

The bytes go straight to storage and never pass through the Dreep API. Three steps:

```ts
// 1. On your server — get a short-lived upload URL
const upload = await dreep.presignUpload({
  filename: "video.mp4",
  contentType: "video/mp4",
  sizeBytes: 84_000_000,
  folder: "uploads/2026",
});

// 2. In the browser — send the file, with progress
import { uploadFile } from "dreep/browser";
await uploadFile({ uploadUrl: upload.uploadUrl, file, onProgress: setProgress });

// 3. On your server — finalize
const asset = await dreep.confirmUpload({ id: upload.id });
```

Until `confirm` is called the asset stays `pending` and is excluded from media listings.

**`uploadFile()` options.** Import it from `dreep/browser`, not `dreep`:

```ts
const controller = new AbortController();

await uploadFile({
  uploadUrl, // from presignUpload()
  file, // a File from an input or drop, or any Blob
  contentType: "video/mp4", // optional — defaults to file.type, must match the presigned one
  onProgress: (percent) => setProgress(percent), // whole numbers, 0 to 100
  signal: controller.signal, // controller.abort() cancels the upload
});
```

- Files over 50 MB go up in 10 MB parts, four at a time.
- Network failures, stalled connections, 429s and 5xx responses are retried up to three times.
- Progress never goes backwards, and reaches 100 only once Dreep has accepted the file.
- Failures throw a `DreepError`. `dreep/browser` exports it with `DreepConnectionError`,
  `DreepNotFoundError` and `DreepValidationError`.

Outside a browser, or without the SDK, a plain `PUT` of the bytes to `uploadUrl` works too.

**Skipping duplicate uploads.** Pass the file's SHA-256 as `contentHash` and Dreep will
tell you if it already stores that content. When it does, `uploadUrl` is absent and you
can go straight to confirm:

```ts
const upload = await dreep.presignUpload({ …, contentHash });

if (!upload.alreadyExists) {
  await uploadFile({ uploadUrl: upload.uploadUrl!, file }); // in the browser
}

const asset = await dreep.confirmUpload({ id: upload.id });
```

`confirm` also accepts a transform, applied before the asset goes `ready`:

```ts
const asset = await dreep.confirmUpload({
  id: upload.id,
  transform: { width: 1200, format: "webp" },
});
```

## Serving media

Every asset comes back with a ready-to-use `url` — use it as is:

```ts
<img src={asset.url} />
```

### `dreep.url(asset, transform)`

Applies a transform to an asset's URL by appending query parameters. It never builds a
URL from scratch — the host and API version are the API's to decide, so the SDK only ever
adds to what the API handed back.

```ts
asset.url;
// https://cdn.dreep.cloud/api/v1/fetch/2f928a3f-1d2a-4a2b

dreep.url(asset, { width: 400, height: 400, fit: "cover", format: "webp" });
// https://cdn.dreep.cloud/api/v1/fetch/2f928a3f-1d2a-4a2b?width=400&height=400&fit=cover&format=webp

dreep.url(asset, { preset: "thumbnail" });
// https://cdn.dreep.cloud/api/v1/fetch/2f928a3f-1d2a-4a2b?p=thumbnail
```

Pure string work — no network call and no API key, so it's safe in a hot render path. If
you store URLs rather than assets, pass the string directly: `dreep.url(storedUrl, { width: 400 })`.

Transforms run on the fly and are cached, so one original serves every size you ask for.
Requesting an image format on a video extracts a thumbnail; requesting `txt` on an image
or PDF runs OCR and returns plain text; requesting `pdf` on a Word, Excel or PowerPoint
file converts it (see [Document conversion](#document-conversion)).

### `dreep.signedUrl(asset, options)`

For assets in **signed** folders, which aren't fetchable with a bare URL. Appends a
time-limited `exp` and `sig` using your project's signing secret. Requires
`signingSecret` in the client config, and the asset's `id` — the signature is computed
over it — so this one takes the asset, not a bare URL string.

```ts
dreep.signedUrl(asset, { expiresIn: 3600 });
// …/fetch/2f928a3f-1d2a-4a2b?exp=1774118400&sig=a3f9e2b1…

dreep.signedUrl(asset, { expiresIn: 900, transform: { width: 800 } });
```

The link stops working at `exp`. Anyone holding it can fetch the asset until then — no
API key needed — so treat a signed URL as a bearer token and keep expiries short.

### `dreep.signedBucketUrl({ baseUrl, key }, options)`

For a connected bucket whose access is set to **Signed links** in the dashboard. Every
file in that bucket then needs a signed link, on your custom domain and on
`cdn.dreep.cloud`. `baseUrl` is where the bucket is served, and `key` is the file's key
in the bucket (unencoded).

```ts
dreep.signedBucketUrl(
  { baseUrl: "https://images.acme.com", key: "products/1.heic" },
  { expiresIn: 3600, transform: { width: 800, format: "webp" } },
);
// https://images.acme.com/products/1.heic?exp=1774118400&format=webp&sig=…&width=800

// Without a custom domain, use the project's Dreep path:
dreep.signedBucketUrl({ baseUrl: "https://cdn.dreep.cloud/acme-a1b2c3", key: "products/1.heic" }, { expiresIn: 3600 });
```

The signature covers the file, the expiry and the transform, so a link can't be edited
to fetch a different file or size. Build links on your server when you render the page;
rotating the signing secret invalidates every link already issued.

### `toDreepUrl(url, { from, to, presets?, transform? })`

Moving from R2 or Cloudflare Images with your bucket connected? Swap your image URLs over.
The file's path and transform options stay the same, and `/cdn-cgi/image/` becomes `/_img/`:

```ts
import { toDreepUrl } from "dreep";

toDreepUrl("https://images.example.com/cdn-cgi/image/width=400/products/1.jpg", {
  from: "https://images.example.com",
  to: "https://cdn.dreep.cloud/your-project",
});
// https://cdn.dreep.cloud/your-project/_img/width=400/products/1.jpg
```

If your own image worker puts a size preset in the path, mark it with `:preset`. Presets
listed in `presets` get those settings; any other becomes `?p=<name>`, for a Dreep preset
with the same name:

```ts
toDreepUrl("https://r2.example.com/i/lightbox/events/1.jpg", {
  from: "https://r2.example.com/i/:preset",
  to: "https://cdn.dreep.cloud/your-project",
  presets: { lightbox: { width: 1600, format: "webp" } },
});
// https://cdn.dreep.cloud/your-project/events/1.jpg?format=webp&width=1600
```

`to` is your **Images URL** from **Settings → Storage**, or your own domain if you've pointed one at Dreep.

`transform` adds options to every converted URL; a preset's settings win where both set one.
URLs that don't match `from` come back unchanged. No API key or client needed.

### Transform parameters

Accepted by `url()`, `signedUrl()`, `upload()` and `confirmUpload()`:

| Parameter              | Applies to          | Description                                                                                                                                                                                 |
| ---------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `format`               | all                 | Output format. Images: `jpeg`, `png`, `webp`, `avif`, `tiff`, `gif`, `heic`, `heif`. Videos: `mp4`, `webm`, `mov`, `hls`, `m3u8`, `gif`. Audio: `mp3`, `wav`, `aac`. Text: `txt` (runs OCR). Documents: `pdf`, `docx`, `odt`, `rtf`, `xlsx`, `ods`, `csv`, `pptx`, `odp` |
| `width`, `height`      | image, video        | Target size in pixels, max 4000                                                                                                                                                             |
| `fit`                  | image, video        | `cover`, `contain`, `fill`, `inside`, `outside`                                                                                                                                             |
| `quality`              | image, video        | 1–100                                                                                                                                                                                       |
| `gravity`              | image               | Crop anchor when resizing                                                                                                                                                                   |
| `crop`                 | image               | Explicit crop, `left,top,width,height`                                                                                                                                                      |
| `dpr`                  | image               | Device pixel ratio multiplier, max 3                                                                                                                                                        |
| `rotate`               | image               | `90`, `180` or `270`                                                                                                                                                                        |
| `blur`                 | image               | Blur sigma                                                                                                                                                                                  |
| `bg`                   | image               | Hex fill colour without `#`, e.g. `ffffff`                                                                                                                                                  |
| `radius`               | image               | Corner radius in px, or `max` for a circle                                                                                                                                                  |
| `trimStart`, `trimEnd` | video               | Trim points in seconds                                                                                                                                                                      |
| `videoCodec`           | video               | `h264`, `vp8`, `vp9`, `hevc`                                                                                                                                                                |
| `fps`                  | video               | Output frame rate                                                                                                                                                                           |
| `page`                 | PDF                 | Page to render when converting a PDF to `png` or `jpeg`. Defaults to 1                                                                                                                      |
| `preset`               | image, video        | A saved preset key, applied instead of individual fields                                                                                                                                    |

Conversion stays within media families — image to image, video to video, HLS or GIF, and
documents within their own family (Word to Word formats or PDF, and so on). Other raw files,
such as ZIPs, are stored as-is.

## Media

```ts
// One page, plus the totals
const { assets, pagination } = await dreep.listMedia({ page: 1, limit: 20 });

assets[0].url; // https://cdn.dreep.cloud/api/v1/fetch/2f928a3f-1d2a-4a2b
pagination.total; // 127 — every asset matching the filter, across all pages

// Filter by folder
const avatars = await dreep.listMedia({
  folder: "avatars/2024",
  recursive: true,
});
const byId = await dreep.listMedia({ folderId: "78b52933-…" });

// Walk every page
for await (const asset of dreep.listAllMedia({ folder: "avatars" })) {
  console.log(asset.filename, asset.url);
}

await dreep.deleteMedia({ id });
```

Deleting an asset removes the original from storage along with every cached transform of
it, and credits the space back against your plan.

## Folders

Folders carry access control, which every asset inside inherits.

```ts
// Creates missing segments, resolves to the leaf folder
const launch = await dreep.createFolder({ path: "2026/q1/launch" });
launch.id; // "78b52933-…"  — pass to uploads as folderId
launch.path; // "2026/q1/launch"

const avatars = await dreep.createFolder({
  name: "Avatars",
  accessControlType: "signed",
  defaultExpirySeconds: 3600,
});

const { folders } = await dreep.listFolders(); // whole project, any depth
const { folders, currentFolder } = await dreep.listFolders({
  path: "avatars/2024",
});
```

Each folder carries `id`, `name`, `slug`, `path`, `parentId` and `accessControlType`.
Because `path` is the full slug path from the project root, one unfiltered `list()` is
enough to build the entire tree.

| Access    | Who can fetch it                                                    |
| --------- | ------------------------------------------------------------------- |
| `public`  | Anyone with the URL. The default                                    |
| `private` | Nobody through the public API — dashboard members only              |
| `signed`  | Anyone holding an unexpired [signed URL](#dreepsignedurlid-options) |

Uploads create folders on demand, so `createFolder` is only necessary when you want to
set access control up front.

## Presets

A named transform you can apply by key, so callers don't repeat parameters and you can
change the recipe without touching call sites.

```ts
const preset = await dreep.createPreset({
  key: "thumbnail",
  name: "Thumbnail",
  width: 200,
  height: 200,
  fit: "cover",
  format: "webp",
});

const presets = await dreep.listPresets();
await dreep.deletePreset({ id: preset.id });

// then, anywhere
dreep.url(asset, { preset: "thumbnail" });
```

## OCR

Extracts text from an image or PDF.

```ts
const { text, blocks } = await dreep.extractText({ file });

// Save the extracted text into Dreep as a .txt asset
const { text, savedAsset } = await dreep.extractText({
  file,
  folder: "receipts/2026",
});
```

`blocks` carries the raw line and word objects with bounding boxes, for when you need
positions rather than just the concatenated text.

Already-uploaded assets can be read without re-uploading, via the `txt` format:

```ts
dreep.url(asset, { format: "txt" });
```

## Background removal

Returns a cutout of the subject with a transparent background, stored as a new asset.

```ts
const asset = await dreep.removeBackground({ file, folder: "products" });
```

It's saved as PNG unless you pass `format: "webp"`, which is smaller and also keeps the
transparency.

The alpha channel is preserved rather than flattened, so one removal serves any number
of background colours as ordinary transforms:

```ts
dreep.url(asset, { bg: "ffffff" });
dreep.url(asset, { bg: "000000" });
```

## Image tags and search

Dreep can say what's in an image ("sneaker", "red", "outdoors") and save those tags on
it, so you can search your media by what it shows. Tagging an image is charged per image
at your plan's usage rate; tagging the same image again, reading tags, setting your own
tags and searching are free.

### Tag images as they're uploaded

```ts
const asset = await dreep.upload({ file, folder: "products", autoTag: true });
asset.tagStatus; // "pending" — tagging happens in the background

// Presigned uploads too: tagging starts once the upload is confirmed
const upload = await dreep.presignUpload({ contentType, sizeBytes, autoTag: true });
```

`tagStatus` moves from `pending` to `done`, or to `failed`, or to `skipped` when the
account had no credit left for tagging. The upload itself always succeeds.

### Tag an image that's already stored

```ts
const { tags } = await dreep.tagMedia({ id: asset.id });
// [{ name: "sneaker", confidence: 98.2, source: "ai" }, …]
```

### Read and set tags

```ts
const { tagStatus, tags } = await dreep.getMediaTags({ id: asset.id });

// Replace the image's tags with your own list (an empty list removes them all)
await dreep.setMediaTags({ id: asset.id, tags: ["red shoe", "summer sale"] });
```

Tags are stored lowercase and may use letters, numbers, spaces and hyphens, up to 50 per
image. Re-tagging only replaces Dreep's own tags; tags you set are kept.

### Search by tag

```ts
// Images carrying every tag
const { assets } = await dreep.listMedia({ tags: ["dog", "beach"] });

// Images carrying any of them
const { assets } = await dreep.listMedia({ tags: ["dog", "cat"], match: "any" });

assets[0].tags; // ["dog", "beach", "sand", …]

// Every tag in the project, most used first — handy for filters and autocomplete
const tags = await dreep.listTags({ search: "sne" });
// [{ name: "sneaker", imageCount: 12 }, …]
```

Only images carry tags, so a tag search never returns files.

### Tag an image without storing it

```ts
const { tags } = await dreep.tagImage({ file, minConfidence: 80 });
```

## Similar images and text search

Index an image once and you can find images that look like it, or find images by
describing them in plain words, with no tags needed. Indexing is charged per image at
your plan's usage rate; indexing the same image again and searching are free.

```ts
// Index uploads as they arrive (or call indexMedia for images already stored)
const asset = await dreep.upload({ file, autoIndex: true });
asset.indexStatus; // "pending", then "done"
await dreep.indexMedia({ id: existing.id });

// Images that look like this one, best first (the image itself isn't returned)
const lookalikes = await dreep.findSimilarMedia({ id: asset.id, limit: 8 });

// Images matching a description
const results = await dreep.searchMedia({ query: "red sneakers on a white background" });
results[0].score; // 0.31
```

Only indexed images can match. Each result is a media item plus a `score` up to 1.
Similar images usually score 0.8 and up, while text matches score much lower (usually
0.2 to 0.35), so pick `minScore` for each separately.

## Document conversion

Word, Excel and PowerPoint files convert to PDF or another format in the same family,
and PDFs convert to Word, or one page to an image:

| Upload                             | Convert to                     |
| ---------------------------------- | ------------------------------ |
| Word: `doc`, `docx`, `odt`, `rtf`  | `pdf`, `docx`, `odt`, `rtf`    |
| Excel: `xls`, `xlsx`, `ods`, `csv` | `pdf`, `xlsx`, `ods`, `csv`    |
| PowerPoint: `ppt`, `pptx`, `odp`   | `pdf`, `pptx`, `odp`           |
| PDF                                | `docx`, or one page as `png`/`jpeg` |

### By URL, for files already in Dreep

```ts
dreep.url(contract, { format: "pdf" });
dreep.url(brochure, { format: "png", page: 2 });
dreep.signedUrl(contract, { expiresIn: 300, transform: { format: "pdf" } });
```

The first request converts the file and the result is cached, so later requests are
served straight from cache and aren't counted again. A large document may answer `202`
while it converts — request it again after a few seconds.

### Upload and convert in one call

```ts
const pdf = await dreep.convertDocument({ file, format: "pdf", folder: "contracts" });

pdf.url;    // https://cdn.dreep.cloud/api/v1/fetch/5c1d8a72….pdf
pdf.status; // "ready"
```

The result is saved as a new asset, in the folder you name (`folder`, `folderId` or
`key`) or the project's default folder. The call waits for the conversion, up to two
minutes; a longer one comes back with `status: "processing"`, and its `url` answers
`202` until it's ready.

Each conversion counts toward your plan's monthly document conversions. On the Free plan,
PDF output is trimmed to the first 5 pages. Running out of conversions, or a paid-only
conversion on Free (PDF to Word, page images past page 5), throws `DreepLimitError`. A
document over the plan's size limit (10 MB on Free, 100 MB on paid plans), an unsupported
format, or a document that can't be converted throws `DreepValidationError`.

## Usage

```ts
const { usage, limits } = await dreep.getUsage();

console.log(`${usage.storageBytes} of ${limits.storageBytes} bytes used`);
```

## Webhooks

Dreep can POST events to your server when async work settles: an upload is ready, a
conversion finishes, an import completes. Add an endpoint under **Developers → Webhooks**
in the dashboard (Pro plan). See the [webhooks guide](https://docs.dreep.cloud/guides/webhooks)
for the event list and payloads.

### Verifying signatures

Every delivery carries a `Dreep-Signature` header. `verifyWebhook()` checks it against the
raw request body and your endpoint's secret (`whsec_…`, shown once when you add the
endpoint), and returns the parsed event:

```ts
import { verifyWebhook } from "dreep";

const event = verifyWebhook({
  payload: rawBody, // string or Buffer, exactly as received
  header: signatureHeader, // the Dreep-Signature header
  secret: process.env.DREEP_WEBHOOK_SECRET,
});

if (event.type === "asset.ready") {
  console.log(event.data.asset.url); // typed for this event
}
```

It throws `DreepWebhookSignatureError` when the header is missing or malformed, the
signature doesn't match, or the timestamp is more than five minutes from your server's
clock. Respond `400` and ignore the body. Pass `toleranceSeconds` to change the window.

**Pass the raw body, not parsed JSON.** The signature covers the exact bytes Dreep sent.
Once a framework parses the body, `JSON.stringify` can't give those bytes back (key order,
spacing and escaping can all differ), so the signature won't match.

#### Express

Use `express.raw()` on the webhook route so `req.body` stays a Buffer. Register it before
any app-wide `express.json()`, or exclude this path from it.

```ts
import express from "express";
import { DreepWebhookSignatureError, verifyWebhook, type DreepWebhookEvent } from "dreep";

const app = express();

app.post("/webhooks/dreep", express.raw({ type: "application/json" }), (req, res) => {
  let event: DreepWebhookEvent;
  try {
    event = verifyWebhook({
      payload: req.body,
      header: req.get("Dreep-Signature"),
      secret: process.env.DREEP_WEBHOOK_SECRET!,
    });
  } catch (error) {
    if (error instanceof DreepWebhookSignatureError) {
      return res.status(400).send(error.message);
    }
    throw error;
  }

  // Respond within 10 seconds; queue anything slow.
  res.sendStatus(200);
  void handleEvent(event);
});
```

#### Next.js route handler

```ts
// app/webhooks/dreep/route.ts
import { DreepWebhookSignatureError, verifyWebhook } from "dreep";

export async function POST(request: Request) {
  const payload = await request.text();

  try {
    const event = verifyWebhook({
      payload,
      header: request.headers.get("Dreep-Signature"),
      secret: process.env.DREEP_WEBHOOK_SECRET!,
    });

    await queueEvent(event);
    return new Response(null, { status: 200 });
  } catch (error) {
    if (error instanceof DreepWebhookSignatureError) {
      return new Response(error.message, { status: 400 });
    }
    throw error;
  }
}
```

`event.id` is the same on every retry and resend of an event, and is also sent as the
`Dreep-Event-Id` header. Store the ids you've handled and skip repeats.

## Errors

Every failure throws a subclass of `DreepError`, carrying the HTTP status and the API's
message.

```ts
import { DreepError, DreepLimitError, DreepNotFoundError } from "dreep";

try {
  const asset = await dreep.upload({ file });
  return asset.url;
} catch (error) {
  if (error instanceof DreepLimitError) {
    // 402 — plan limit reached
    console.log(error.featureKey, error.used, error.limit);
  } else if (error instanceof DreepError) {
    console.log(error.status, error.message);
  }
}
```

| Class                        | Status | Raised when                                                    |
| ---------------------------- | ------ | -------------------------------------------------------------- |
| `DreepAuthError`             | 401    | Missing, malformed or revoked API key                          |
| `DreepValidationError`       | 400    | Invalid parameters — `error.validationErrors` lists each field |
| `DreepNotFoundError`         | 404    | Unknown asset, folder or preset                                |
| `DreepConflictError`         | 409    | Confirming an upload whose bytes haven't landed yet            |
| `DreepLimitError`            | 402    | Plan limit reached — carries `featureKey`, `used`, `limit`     |
| `DreepConnectionError`       | —      | Network failure or timeout                                     |
| `DreepWebhookSignatureError` | —      | `verifyWebhook()` rejected a delivery — `error.code` says why  |

Timeouts and 5xx responses on safe, idempotent requests are retried twice with
exponential backoff. Uploads are never retried automatically, except by `uploadFile()` in the
browser, where sending the same bytes again is safe.

## Cancelling and timeouts

Requests time out after 30 seconds, or 60 for `uploadFromUrl()`. File uploads don't — a large file can legitimately take
minutes — so pass a `signal` when you want to bound one:

```ts
const asset = await dreep.upload({
  file,
  signal: AbortSignal.timeout(120_000),
});

const controller = new AbortController();
const pending = dreep.listMedia({ signal: controller.signal });
controller.abort(); // throws DreepConnectionError
```

Every method accepts `signal`.

## TypeScript

Types ship with the package — no `@types/dreep` needed. The transform parameters are a
discriminated set, so invalid combinations are caught at compile time:

```ts
import type { Asset, Folder, Preset, TransformParams } from "dreep";

dreep.url(asset, { width: 400, fit: "cover" }); // ok
dreep.url(asset, { fit: "squish" }); // Type error
dreep.url(asset, { width: 99_999 }); // Type error — max 4000
```

## Contributing

Issues and pull requests are welcome. For anything larger than a bug fix, open an issue
first so we can agree on the shape before you write code.

### Setup

Requires Node.js 18 or later.

```bash
git clone https://github.com/IndigoSoftwares21/dreep-js
cd dreep-js
npm ci            # not `npm install` — respects the lockfile exactly
npm test
```

| Script                     | What it does                                                        |
| -------------------------- | ------------------------------------------------------------------- |
| `npm run build`            | Two `tsc` passes → ESM in `dist/`, CJS in `dist/cjs/`, plus `.d.ts` |
| `npm test`                 | Unit tests via the built-in `node:test` runner, `fetch` stubbed     |
| `npm run test:integration` | Hits a real API — needs `DREEP_API_KEY`, skipped without it         |
| `npm run typecheck`        | `tsc --noEmit` across src and tests                                 |
| `npm run lint`             | Formatting and lint                                                 |

### Running against a local API

Point the SDK at a local `dreep_server` with `DREEP_API_URL` and `DREEP_CDN_URL`. These
are deliberately undocumented in the public config — they exist for development, not as
a self-hosting feature, so don't add them to the client options type.

```bash
DREEP_API_URL=http://localhost:6969 npm run test:integration
```

### House rules

- **No runtime dependencies.** This is the one rule with no exceptions. Everything the
  SDK needs — `fetch`, `FormData`, `crypto` — is in Node 18+. A dependency here becomes
  a dependency in every customer's server, and a supply-chain surface we don't control.
  Dev dependencies need a good reason too.
- **The README is the spec.** If a change alters the public API, update the README in the
  same PR. It's what users read, and it's what we design against.
- **Both module formats must work.** `npm pack`, then verify `require("dreep")` and
  `import "dreep"` both resolve before opening the PR.
- **Everything the API returns is unwrapped.** The HTTP layer strips the
  `{ message, code, data }` envelope; resources return the payload directly.
- **Errors are typed.** A new failure mode gets a `DreepError` subclass, not a bare
  `throw`.

### Releasing

Publishing is done from CI with npm provenance, so the tarball is cryptographically
linked to the commit that built it. Every merge to `main` runs the publish workflow,
but it only publishes when the version in `package.json` isn't on npm yet. So a
release is a version bump in a PR:

```bash
npm version minor --no-git-tag-version   # updates package.json and package-lock.json
```

Merging that PR publishes the package and pushes the release tag.

> **`1.0.0` can never be published.** That version was published and unpublished under
> this package name in 2021, and npm permanently reserves used version numbers. The
> first stable release is `1.0.1`.

## License

[MIT](LICENSE) © Dreep

Free to use, modify and distribute, including commercially. The software is provided as
is, without warranty.
