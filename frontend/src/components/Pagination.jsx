export default function Pagination({ page, limit, count, onPage }) {
  const hasNext = count === limit; 

  return (
    <div className="flex items-center justify-between border-t border-line px-4 py-3 bg-white">
      <span className="text-xs text-ink-soft">
        Page <span className="font-mono-data font-medium text-ink">{page}</span> · {count} shown
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
          className="px-3 py-1.5 border border-gray-300 rounded text-xs font-medium bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:hover:bg-white disabled:cursor-not-allowed transition"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={!hasNext}
          onClick={() => onPage(page + 1)}
          className="px-3 py-1.5 border border-gray-300 rounded text-xs font-medium bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:hover:bg-white disabled:cursor-not-allowed transition"
        >
          Next
        </button>
      </div>
    </div>
  );
}