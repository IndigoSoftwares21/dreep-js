import { ERROR_MESSAGE } from "@/constants/errors";
import DreepError from "@/errors/DreepError";
import createRequest from "@/http/createRequest";
import confirmUpload, { type ConfirmUploadParams } from "@/resources/confirmUpload";
import createFolder, { type CreateFolderParams } from "@/resources/createFolder";
import convertDocument, { type ConvertDocumentParams } from "@/resources/convertDocument";
import createPreset, { type CreatePresetParams } from "@/resources/createPreset";
import deleteMedia, { type DeleteMediaParams } from "@/resources/deleteMedia";
import deletePreset, { type DeletePresetParams } from "@/resources/deletePreset";
import extractText, {
  type ExtractedText,
  type ExtractTextParams,
} from "@/resources/extractText";
import findSimilarMedia, { type FindSimilarMediaParams } from "@/resources/findSimilarMedia";
import getMediaTags, { type GetMediaTagsParams } from "@/resources/getMediaTags";
import getUsage from "@/resources/getUsage";
import indexMedia, { type IndexMediaParams } from "@/resources/indexMedia";
import listAllMedia, { type ListAllMediaParams } from "@/resources/listAllMedia";
import listFolders, { type ListFoldersParams } from "@/resources/listFolders";
import listMedia, { type ListMediaParams } from "@/resources/listMedia";
import listPresets from "@/resources/listPresets";
import listTags, { type ListTagsParams } from "@/resources/listTags";
import presignUpload, { type PresignUploadParams } from "@/resources/presignUpload";
import removeBackground, {
  type RemoveBackgroundParams,
} from "@/resources/removeBackground";
import searchMedia, { type SearchMediaParams } from "@/resources/searchMedia";
import setMediaTags, { type SetMediaTagsParams } from "@/resources/setMediaTags";
import tagImage, { type TagImageParams } from "@/resources/tagImage";
import tagMedia, { type TagMediaParams } from "@/resources/tagMedia";
import upload, { type UploadParams } from "@/resources/upload";
import uploadFromUrl, { type UploadFromUrlParams } from "@/resources/uploadFromUrl";
import buildAssetUrl from "@/url/buildAssetUrl";
import buildSignedAssetUrl from "@/url/buildSignedAssetUrl";
import buildSignedBucketUrl from "@/url/buildSignedBucketUrl";
import assertServerRuntime from "@/utils/assertServerRuntime";
import type {
  Asset,
  BackgroundRemovedAsset,
  MediaListing,
  MediaListItem,
  PresignedUpload,
} from "@/types/asset";
import type { DreepConfig } from "@/types/config";
import type { ConvertedDocument } from "@/types/document";
import type { Folder, FolderListing } from "@/types/folder";
import type { Preset } from "@/types/preset";
import type { MediaTags, SavedTag, TagCount, TaggedImage, TaggedMedia } from "@/types/tag";
import type { RequestFn } from "@/types/request";
import type { IndexedMedia, SearchResult } from "@/types/search";
import type { TransformParams } from "@/types/transform";
import type { BucketTarget, SignableAsset, UrlTarget } from "@/types/urlTarget";
import type { Usage } from "@/types/usage";

/** Resources receive the request function from the client, never from callers. */
type Public<TParams> = Omit<TParams, "request">;

export interface SignedUrlOptions {
  /** Seconds from now until the link stops working. */
  expiresIn: number;
  transform?: TransformParams | undefined;
}

/**
 * The Dreep client.
 *
 * The only class in the codebase, and deliberately thin: it validates the
 * config, builds the request function once, and hands it to the resource
 * functions that hold the actual behaviour.
 *
 * @example
 * const dreep = new Dreep({ apiKey: process.env.DREEP_API_KEY });
 * const asset = await dreep.upload({ file, folder: "avatars" });
 * dreep.url(asset, { width: 400, format: "webp" });
 */
class Dreep {
  readonly #request: RequestFn;
  readonly #signingSecret: string | undefined;

  constructor({ apiKey, signingSecret }: DreepConfig) {
    assertServerRuntime();

    if (!apiKey) {
      throw new DreepError(ERROR_MESSAGE.MISSING_API_KEY);
    }

    this.#request = createRequest({ apiKey });
    this.#signingSecret = signingSecret;
  }

  /** Uploads a file, optionally transforming it before storage. */
  upload(params: Public<UploadParams>): Promise<Asset> {
    return upload({ ...params, request: this.#request });
  }

  /** Stores an image from a link: Dreep downloads it for you. */
  uploadFromUrl(params: Public<UploadFromUrlParams>): Promise<Asset> {
    return uploadFromUrl({ ...params, request: this.#request });
  }

  /** Starts a direct-to-storage upload for large files and browser clients. */
  presignUpload(params: Public<PresignUploadParams>): Promise<PresignedUpload> {
    return presignUpload({ ...params, request: this.#request });
  }

  /** Finalizes a presigned upload once its bytes are in storage. */
  confirmUpload(params: Public<ConfirmUploadParams>): Promise<Asset> {
    return confirmUpload({ ...params, request: this.#request });
  }

  /** Lists one page of media, with pagination totals. */
  listMedia(params: Public<ListMediaParams> = {}): Promise<MediaListing> {
    return listMedia({ ...params, request: this.#request });
  }

  /** Walks every page of a listing, yielding assets one at a time. */
  listAllMedia(
    params: Public<ListAllMediaParams> = {},
  ): AsyncGenerator<MediaListItem> {
    return listAllMedia({ ...params, request: this.#request });
  }

  /** Deletes an asset along with its cached transforms. */
  deleteMedia(params: Public<DeleteMediaParams>): Promise<void> {
    return deleteMedia({ ...params, request: this.#request });
  }

  /** Creates a folder, including any missing segments of a path. */
  createFolder(params: Public<CreateFolderParams>): Promise<Folder> {
    return createFolder({ ...params, request: this.#request });
  }

  /** Lists folders, with their full paths. */
  listFolders(params: Public<ListFoldersParams> = {}): Promise<FolderListing> {
    return listFolders({ ...params, request: this.#request });
  }

  /** Saves a named transform. */
  createPreset(params: Public<CreatePresetParams>): Promise<Preset> {
    return createPreset({ ...params, request: this.#request });
  }

  /** Every saved preset on the project. */
  listPresets(): Promise<Preset[]> {
    return listPresets({ request: this.#request });
  }

  /** Deletes a preset. */
  deletePreset(params: Public<DeletePresetParams>): Promise<void> {
    return deletePreset({ ...params, request: this.#request });
  }

  /** Cuts the subject out of an image, keeping the alpha channel. */
  removeBackground(params: Public<RemoveBackgroundParams>): Promise<BackgroundRemovedAsset> {
    return removeBackground({ ...params, request: this.#request });
  }

  /**
   * Converts a document - Word to PDF, PDF to Word, a spreadsheet to CSV, a
   * PDF page to an image - and stores the result as a new asset.
   */
  convertDocument(params: Public<ConvertDocumentParams>): Promise<ConvertedDocument> {
    return convertDocument({ ...params, request: this.#request });
  }

  /** Runs OCR over an image or PDF. */
  extractText(params: Public<ExtractTextParams>): Promise<ExtractedText> {
    return extractText({ ...params, request: this.#request });
  }

  /** Tags an image without storing it. Charged per image. */
  tagImage(params: Public<TagImageParams>): Promise<TaggedImage> {
    return tagImage({ ...params, request: this.#request });
  }

  /** Tags a stored image now and saves the tags on it. Charged per image. */
  tagMedia(params: Public<TagMediaParams>): Promise<TaggedMedia> {
    return tagMedia({ ...params, request: this.#request });
  }

  /** A stored image's saved tags, and whether background tagging is done. */
  getMediaTags(params: Public<GetMediaTagsParams>): Promise<MediaTags> {
    return getMediaTags({ ...params, request: this.#request });
  }

  /** Replaces a stored image's tags with your own list. Free. */
  setMediaTags(params: Public<SetMediaTagsParams>): Promise<SavedTag[]> {
    return setMediaTags({ ...params, request: this.#request });
  }

  /** The project's tags with image counts, most used first. */
  listTags(params: Public<ListTagsParams> = {}): Promise<TagCount[]> {
    return listTags({ ...params, request: this.#request });
  }

  /** Indexes a stored image for similar and text search. Charged per image. */
  indexMedia(params: Public<IndexMediaParams>): Promise<IndexedMedia> {
    return indexMedia({ ...params, request: this.#request });
  }

  /** The indexed images that look most like this one, best first. Searching is free. */
  findSimilarMedia(params: Public<FindSimilarMediaParams>): Promise<SearchResult[]> {
    return findSimilarMedia({ ...params, request: this.#request });
  }

  /** Finds indexed images by a text description, best first. Searching is free. */
  searchMedia(params: Public<SearchMediaParams>): Promise<SearchResult[]> {
    return searchMedia({ ...params, request: this.#request });
  }

  /** Storage consumed, and how many images, files and folders the project holds. */
  getUsage(): Promise<Usage> {
    return getUsage({ request: this.#request });
  }

  /**
   * Applies a transform to an asset's URL. Pure string work — no network call
   * and no API key, so it's safe in a render path.
   */
  url(target: UrlTarget, transform?: TransformParams): string {
    return buildAssetUrl({ target, transform });
  }

  /**
   * A time-limited URL for an asset in a signed folder. Requires
   * `signingSecret` in the client config.
   */
  signedUrl(asset: SignableAsset, { expiresIn, transform }: SignedUrlOptions): string {
    return buildSignedAssetUrl({
      asset,
      signingSecret: this.#signingSecret,
      expiresIn,
      transform,
    });
  }

  /**
   * A time-limited URL for a file in a connected bucket set to "Signed
   * links". Requires `signingSecret` in the client config.
   *
   * @example
   * dreep.signedBucketUrl(
   *   { baseUrl: "https://images.acme.com", key: "products/1.heic" },
   *   { expiresIn: 3600, transform: { width: 800, format: "webp" } },
   * );
   */
  signedBucketUrl(target: BucketTarget, { expiresIn, transform }: SignedUrlOptions): string {
    return buildSignedBucketUrl({
      target,
      signingSecret: this.#signingSecret,
      expiresIn,
      transform,
    });
  }
}

export default Dreep;
