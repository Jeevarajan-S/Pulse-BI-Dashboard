import React from 'react';
import { HiOutlineChevronLeft, HiOutlineChevronRight } from 'react-icons/hi';

const Pagination = ({ page, totalPages, total, limit, onPageChange }) => {
  if (total === 0) return null;

  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div className="flex items-center justify-between px-4 py-3.5 border-t border-ink-100">
      <p className="text-sm text-ink-500">
        Showing <span className="font-semibold text-ink-700">{start}–{end}</span> of{' '}
        <span className="font-semibold text-ink-700">{total}</span>
      </p>
      <div className="flex items-center gap-2">
        <button
          className="btn-secondary px-2.5 py-2"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          <HiOutlineChevronLeft />
        </button>
        <span className="text-sm font-medium text-ink-600 px-2">
          Page {page} of {totalPages}
        </span>
        <button
          className="btn-secondary px-2.5 py-2"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          <HiOutlineChevronRight />
        </button>
      </div>
    </div>
  );
};

export default Pagination;
