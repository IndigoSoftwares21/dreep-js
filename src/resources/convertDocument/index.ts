import { API_PATH, BODY_FIELD, QUERY_PARAM } from "@/constants/api";
import { HTTP_METHOD } from "@/constants/http";
import buildFormData from "@/utils/buildFormData";
import type { ConvertedDocument, ConvertFormat } from "@/types/document";
import type { FolderTarget, ResourceParams } from "@/types/resource";
import type { UploadFile } from "@/types/upload";

export interface ConvertDocumentParams extends ResourceParams, FolderTarget {
  file: UploadFile;
  filename?: string | undefined;
  /** What to convert to. Documents convert within their family; PDFs to docx, png or jpeg. */
  format: ConvertFormat;
  /** Only for a PDF converted to png or jpeg: which page. Defaults to 1. */
  page?: number | undefined;
  /** Full S3-style object key for the result. Mutually exclusive with folder. */
  key?: string | undefined;
}

/**
 * Converts a document - Word to PDF, PDF to Word, a spreadsheet to CSV, a PDF
 * page to an image - and stores the result as a new asset, in the given folder
 * or the project's default one.
 *
 * @example
 * const pdf = await convertDocument({ request, file, format: "pdf" });
 */
const convertDocument = ({
  request,
  file,
  filename,
  format,
  page,
  key,
  folder,
  folderId,
  autoCreateFolders,
  signal,
}: ConvertDocumentParams): Promise<ConvertedDocument> =>
  buildFormData({
    file,
    filename,
    fields: {
      [QUERY_PARAM.FORMAT]: format,
      [QUERY_PARAM.PAGE]: page,
      [BODY_FIELD.KEY]: key,
      [BODY_FIELD.FOLDER]: folder,
      [BODY_FIELD.FOLDER_ID]: folderId,
      [BODY_FIELD.AUTO_CREATE_FOLDERS]: autoCreateFolders,
    },
  })
    .then((formData) =>
      request<{ asset: ConvertedDocument }>({
        method: HTTP_METHOD.POST,
        path: API_PATH.CONVERT,
        formData,
        signal,
      }),
    )
    // The API wraps the result as { asset }.
    .then(({ asset }) => asset);

export default convertDocument;
