import { useState } from "react";
import { BiChevronDown, BiChevronRight, BiChevronLeft } from "react-icons/bi";
import { Loader } from "../../components";

/**
 * Common Table Component
 * Props:
 * - columns: [{ key, label, render?: (row) => JSX }]
 * - data: array of objects
 * - expandedRender?: (row) => JSX (optional)
 * - loading?: boolean
 * - page?: number
 * - totalPages?: number
 * - onPageChange?: (page) => void
 * - keyField?: string (default: '_id')
 */
const Table = ({
  columns = [],
  data = [],
  expandedRender,
  loading = false,
  page = 1,
  totalPages = 1,
  onPageChange,
  keyField = "_id",
}) => {
  const [expandedRows, setExpandedRows] = useState({});

  const toggleRow = (id) => {
    setExpandedRows((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const goToPage = (p) => {
    if (onPageChange && p >= 1 && p <= totalPages) onPageChange(p);
  };

  const renderPagination = () => {
    if (totalPages <= 1) return null;

    const maxVisible = 5;
    const pages = [];
    let start = Math.max(1, page - Math.floor(maxVisible / 2));
    let end = Math.min(totalPages, start + maxVisible - 1);
    if (end - start < maxVisible - 1) {
      start = Math.max(1, end - maxVisible + 1);
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    return (
      <div className="flex justify-center items-center mt-6 gap-1">
        <button
          onClick={() => goToPage(page - 1)}
          disabled={page === 1}
          className={`p-2 rounded ${
            page === 1
              ? "text-gray-400 cursor-not-allowed"
              : "text-brand-700 hover:bg-brand-100"
          }`}
        >
          <BiChevronLeft size={20} />
        </button>

        {pages.map((p) => (
          <button
            key={p}
            onClick={() => goToPage(p)}
            className={`px-3 py-1.5 rounded font-medium transition-all ${
              p === page
                ? "bg-brand-600 text-white"
                : "text-gray-700 hover:bg-brand-100"
            }`}
          >
            {p}
          </button>
        ))}

        <button
          onClick={() => goToPage(page + 1)}
          disabled={page === totalPages}
          className={`p-2 rounded ${
            page === totalPages
              ? "text-gray-400 cursor-not-allowed"
              : "text-brand-700 hover:bg-brand-100"
          }`}
        >
          <BiChevronRight size={20} />
        </button>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader />
      </div>
    );
  }

  return (
    <div className="overflow-x-auto mt-6">
      <table className="w-full border-collapse">
        <thead className="bg-brand-100">
          <tr>
            {expandedRender && <th className="p-3 w-10"></th>}
            {columns.map((col) => (
              <th key={col.key} className="p-3 text-left">
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 && (
            <tr>
              <td
                colSpan={columns.length + (expandedRender ? 1 : 0)}
                className="text-center p-6 text-gray-500"
              >
                No records found.
              </td>
            </tr>
          )}

          {data.map((row) => (
            <>
              <tr
                key={row[keyField]}
                className={`border-b hover:bg-gray-50 ${
                  expandedRender ? "cursor-pointer" : ""
                }`}
                onClick={() => expandedRender && toggleRow(row[keyField])}
              >
                {expandedRender && (
                  <td className="p-3 w-10">
                    {expandedRows[row[keyField]] ? (
                      <BiChevronDown className="size-5" />
                    ) : (
                      <BiChevronRight className="size-5" />
                    )}
                  </td>
                )}

                {columns.map((col) => (
                  <td key={col.key} className="p-3">
                    {col.render ? col.render(row) : row[col.key] ?? "-"}
                  </td>
                ))}
              </tr>

              {expandedRender && expandedRows[row[keyField]] && (
                <tr>
                  <td
                    colSpan={columns.length + 1}
                    className="bg-gray-50 p-4 border-b"
                  >
                    {expandedRender(row)}
                  </td>
                </tr>
              )}
            </>
          ))}
        </tbody>
      </table>

      {renderPagination()}
    </div>
  );
};

export default Table;
