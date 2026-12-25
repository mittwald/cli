import {
  assertStatus,
  extractTotalCountHeader,
  Response,
} from "@mittwald/api-client-commons";
import { SuccessfulResponse } from "./SuccessfulResponse.js";

/**
 * The query parameters that select one page of a paginated list operation. (A
 * type instead of an interface, so that it can be passed as `queryParameters`,
 * which have an index signature.)
 */
export type PageParameters = {
  limit: number;
  skip: number;
};

/** The items of a successful response of a paginated list operation. */
export type PageItem<TResponse extends Response> = SuccessfulResponse<
  TResponse,
  200
>["data"] extends (infer T)[]
  ? T
  : never;

/**
 * The page size used by `fetchAllPages` unless another one is given. Some list
 * operations reject larger limits than the OpenAPI spec says (for example, the
 * conversations list allows at most 250), so this stays on the safe side.
 */
export const defaultPageSize = 100;

/**
 * Fetches all pages of a paginated list operation of the mStudio API and
 * returns their items in order. Each response must have the status 200.
 *
 * Fetching stops once the number of items from the `X-Pagination-TotalCount`
 * header has been fetched. Without that header, it stops at the first page that
 * has fewer items than requested. It always stops at an empty page.
 *
 * @example
 *   const projects = await fetchAllPages((page) =>
 *     apiClient.project.listProjects({ queryParameters: page }),
 *   );
 *
 * @param requestPage Requests the given page.
 * @param pageSize The number of items to request per page.
 */
export async function fetchAllPages<TResponse extends Response>(
  requestPage: (page: PageParameters) => Promise<TResponse>,
  pageSize = defaultPageSize,
): Promise<PageItem<TResponse>[]> {
  const items: PageItem<TResponse>[] = [];

  for (;;) {
    // Skip what was fetched so far (instead of a multiple of the page size),
    // in case the API returns fewer items per page than requested.
    const response = await requestPage({ limit: pageSize, skip: items.length });
    assertStatus(response, 200);

    const page = response.data as PageItem<TResponse>[];
    items.push(...page);

    const totalCount = findTotalCount(response);
    const isLastPage =
      page.length === 0 ||
      (totalCount === undefined
        ? page.length < pageSize
        : items.length >= totalCount);

    if (isLastPage) {
      return items;
    }
  }
}

function findTotalCount(response: Response): number | undefined {
  try {
    return extractTotalCountHeader(response);
  } catch {
    return undefined;
  }
}
