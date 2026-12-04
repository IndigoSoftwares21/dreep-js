import toNumber from "@/utils/toNumber";
import type { SearchListing, SearchResult } from "@/types/search";

interface ToSearchResultsParams {
  listing: SearchListing;
}

/** A search response's results, with sizeBytes as a number like listMedia. */
const toSearchResults = ({ listing }: ToSearchResultsParams): SearchResult[] =>
  listing.assets.map((asset) => ({
    ...asset,
    sizeBytes: toNumber({ value: asset.sizeBytes }),
  }));

export default toSearchResults;
