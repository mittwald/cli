/** The query parameters that select one page of a paginated list operation. */
export interface PageParameters {
  limit: number;
  skip: number;
}

/** The page size used by `fetchAllPages` unless another one is given. */
export const defaultPageSize = 100;

/**
 * Fetches all pages of a paginated list operation of the mStudio API and
 * returns their items in order. Fetching stops at the first page that has fewer
 * items than requested.
 *
 * @example
 *   const projects = await fetchAllPages(async (page) => {
 *     const r = await apiClient.project.listProjects({
 *       queryParameters: page,
 *     });
 *     assertStatus(r, 200);
 *     return r.data;
 *   });
 *
 * @param fetchPage Fetches the items of the given page; it is responsible for
 *   checking the response status.
 * @param pageSize The number of items to request per page.
 */
export async function fetchAllPages<T>(
  fetchPage: (page: PageParameters) => Promise<T[]>,
  pageSize = defaultPageSize,
): Promise<T[]> {
  const items: T[] = [];

  for (let skip = 0; ; skip += pageSize) {
    const page = await fetchPage({ limit: pageSize, skip });
    items.push(...page);

    const isLastPage = page.length < pageSize;
    if (isLastPage) {
      return items;
    }
  }
}
