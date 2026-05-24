// Build the pagination
export function buildPagination(total, page, perPage) {
    const currentPage = page;
    const lastPage = total === 0 ? 0 : Math.ceil(total / perPage);
    const from = (currentPage - 1) * perPage;
    const to = from >= total ? from : Math.min(from + perPage, total);
  
    return {
      total,
      lastPage,
      prevPage: currentPage > 1 && lastPage > 0 ? currentPage - 1 : null,
      nextPage: currentPage < lastPage ? currentPage + 1 : null,
      perPage,
      currentPage,
      from,
      to,
    };
  }
  
  // Parse the page parameter
  export function parsePage(query, res) {
    if (query.page === undefined) {
      return 1;
    }
    const page = Number(query.page);
    if (!Number.isInteger(page) || page < 1) {
      res.status(400).json({
        error: true,
        message:
          "Invalid page parameter. Must be an integer greater than or equal to 1.",
      });
      return null;
    }
    return page;
  }
  