export function Pagination({
  currentPage,
  totalItems,
  itemsPerPage = 10,
  onPageChange,
}) {
  const safePerPage = Math.max(1, Number(itemsPerPage) || 10);
  const totalPages = Math.ceil(totalItems / safePerPage);
  if (totalItems <= 0 || totalPages <= 1) return null;

  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startItem = (safeCurrentPage - 1) * safePerPage + 1;
  const endItem = Math.min(safeCurrentPage * safePerPage, totalItems);
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <nav
      className="expense-pagination-wrapper"
      aria-label="Expenses pagination"
    >
      <span className="expense-pagination-info">
        Showing {startItem}–{endItem} of {totalItems}
      </span>

      <ul className="expense-pagination">
        <li>
          <button
            type="button"
            className="expense-page-btn"
            aria-label="Previous page"
            disabled={safeCurrentPage === 1}
            onClick={() => onPageChange(safeCurrentPage - 1)}
          >
            <i className="bi bi-chevron-left" />
          </button>
        </li>

        {pages.map((page) => (
          <li key={page}>
            <button
              type="button"
              className={`expense-page-btn${page === safeCurrentPage ? " active" : ""}`}
              aria-current={page === safeCurrentPage ? "page" : undefined}
              onClick={() => onPageChange(page)}
            >
              {page}
            </button>
          </li>
        ))}

        <li>
          <button
            type="button"
            className="expense-page-btn"
            aria-label="Next page"
            disabled={safeCurrentPage === totalPages}
            onClick={() => onPageChange(safeCurrentPage + 1)}
          >
            <i className="bi bi-chevron-right" />
          </button>
        </li>
      </ul>
    </nav>
  );
}
