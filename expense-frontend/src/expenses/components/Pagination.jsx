export function Pagination({
  currentPage,
  totalItems,
  itemsPerPage = 10,
  onPageChange,
}) {
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  if (totalPages <= 1) return null;

  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);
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
            disabled={currentPage === 1}
            onClick={() => onPageChange(currentPage - 1)}
          >
            <i className="bi bi-chevron-left" />
          </button>
        </li>

        {pages.map((page) => (
          <li key={page}>
            <button
              type="button"
              className={`expense-page-btn${page === currentPage ? " active" : ""}`}
              aria-current={page === currentPage ? "page" : undefined}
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
            disabled={currentPage === totalPages}
            onClick={() => onPageChange(currentPage + 1)}
          >
            <i className="bi bi-chevron-right" />
          </button>
        </li>
      </ul>
    </nav>
  );
}
