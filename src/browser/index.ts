// The `dreep/browser` entry point. Nothing here may import the Dreep client or
// a `node:` module: this is the only part of the package that runs in a page.
export { default as uploadFile } from "@/browser/uploadFile";

export { default as DreepError } from "@/errors/DreepError";
export { default as DreepConnectionError } from "@/errors/DreepConnectionError";
export { default as DreepNotFoundError } from "@/errors/DreepNotFoundError";
export { default as DreepValidationError } from "@/errors/DreepValidationError";

export type { UploadFileParams } from "@/browser/uploadFile";
