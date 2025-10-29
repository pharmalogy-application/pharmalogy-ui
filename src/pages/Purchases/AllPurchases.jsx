// src/pages/Purchases/AllPurchases.jsx
import axios from "axios";
import { Fragment, useEffect, useState } from "react";
import {
  BiChevronDown,
  BiChevronRight,
  BiSearch,
  BiPlusCircle,
  BiChevronLeft,
  BiChevronRight as BiChevronNext,
} from "react-icons/bi";
import { useNavigate } from "react-router-dom";
import CsvMapper from "./CsvMapper";
import { Loader } from "../../components";

const API_BASE = "/api";

const AllPurchases = () => {
  const [bills, setBills] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploadSummary, setUploadSummary] = useState(null);
  const [expanded, setExpanded] = useState({});

  // Pagination
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  const navigate = useNavigate();

  /* ---------------- Fetch Bills ---------------- */
  const fetchBills = async (pageToFetch = 1) => {
    try {
      setLoading(true);
      const { data } = await axios.get(`${API_BASE}/purchase-bills`, {
        params: { search, page: pageToFetch, limit },
        withCredentials: true,
      });
      setBills(data.bills || []);
      setPage(data.currentPage || 1);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      console.error("Failed to fetch purchase bills:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBills(1);
  }, []);

  // Debounced search
  useEffect(() => {
    const delay = setTimeout(() => fetchBills(1), 500);
    return () => clearTimeout(delay);
  }, [search]);

  const toggleExpand = (id) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  /* ---------------- Pagination Controls ---------------- */
  const goToPage = (p) => {
    if (p >= 1 && p <= totalPages && p !== page) fetchBills(p);
  };

  const renderPagination = () => {
    if (totalPages <= 1) return null;

    const pagesToShow = [];
    const maxVisible = 5;
    let start = Math.max(1, page - Math.floor(maxVisible / 2));
    let end = Math.min(totalPages, start + maxVisible - 1);
    if (end - start < maxVisible - 1) {
      start = Math.max(1, end - maxVisible + 1);
    }

    for (let i = start; i <= end; i++) pagesToShow.push(i);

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

        {pagesToShow.map((p) => (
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
          <BiChevronNext size={20} />
        </button>
      </div>
    );
  };

  return (
    <div>
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-semibold text-brand-700">
            All Purchases
          </h2>
          <div className="flex items-center gap-2 border rounded-lg px-2 py-1 mt-2">
            <input
              type="text"
              placeholder="Search by supplier, invoice, or product..."
              className="rounded-lg p-1 outline-none flex-1"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <BiSearch className="size-5 text-gray-500" />
          </div>
        </div>

        <div className="flex gap-2">
          <CsvMapper
            onComplete={(summary) => {
              setUploadSummary(summary);
              fetchBills(1);
            }}
          />
          <button
            onClick={() => navigate("/purchases")}
            className="px-4 py-2 flex items-center gap-2 rounded-lg bg-brand-600 text-white hover:bg-brand-700 shadow"
          >
            <BiPlusCircle /> Add Purchase
          </button>
        </div>
      </div>

      {/* Upload Summary */}
      {uploadSummary && (
        <div className="mt-4 p-4 rounded bg-green-50 border border-green-200 text-green-800">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-medium">
                {uploadSummary.message || "CSV Import Result"}
              </p>
              {/* If response contains purchaseBill */}
              {uploadSummary.purchaseBill ? (
                <div className="mt-2 text-sm">
                  <p>
                    <strong>Supplier:</strong>{" "}
                    {uploadSummary.purchaseBill.supplierName || "-"}
                  </p>
                  <p>
                    <strong>Total Amount:</strong> ₹
                    {Number(
                      uploadSummary.purchaseBill.totalAmount || 0
                    ).toFixed(2)}
                  </p>
                  <p>
                    <strong>Items:</strong>{" "}
                    {uploadSummary.purchaseBill.items?.length ?? 0}
                  </p>
                </div>
              ) : null}
            </div>
            <button
              onClick={() => setUploadSummary(null)}
              className="px-3 py-1 bg-white border rounded hover:bg-gray-50"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Loader or Table */}
      {loading ? (
        <div className="mt-6 flex justify-center items-center h-64">
          <Loader />
        </div>
      ) : (
        <>
          <div className="overflow-x-auto mt-6 w-full">
            <table className="w-full border-collapse table-auto">
              <thead className="bg-brand-100">
                <tr>
                  <th className="p-3 w-10"></th>
                  <th className="p-3 text-left">Supplier</th>
                  <th className="p-3 text-left">Invoice</th>
                  <th className="p-3 text-left">Purchased Date</th>
                  <th className="p-3 text-left">Status</th>
                  <th className="p-3 text-left">Total Amount</th>
                </tr>
              </thead>
              <tbody>
                {bills.length > 0 ? (
                  bills.map((bill, idx) => (
                    <Fragment key={bill._id}>
                      <tr
                        className={`border-b hover:bg-gray-50 cursor-pointer transition-all duration-150 ${
                          expanded[bill._id] ? "bg-brand-50" : ""
                        }`}
                        onClick={() => toggleExpand(bill._id)}
                      >
                        <td className="p-3 w-10">
                          {expanded[bill._id] ? (
                            <BiChevronDown className="size-5" />
                          ) : (
                            <BiChevronRight className="size-5" />
                          )}
                        </td>
                        <td className="p-3">{bill.supplierName}</td>
                        <td className="p-3">{bill.invoiceNumber || "-"}</td>
                        <td className="p-3">
                          {bill.purchasedDate
                            ? new Date(bill.purchasedDate).toLocaleDateString()
                            : "-"}
                        </td>
                        <td className="p-3">
                          {bill.paymentStatus || "Pending"}
                        </td>
                        <td className="p-3 font-semibold">
                          ₹{Number(bill.totalAmount || 0).toFixed(2)}
                        </td>
                      </tr>

                      {expanded[bill._id] && (
                        <tr>
                          <td
                            colSpan="6"
                            className="bg-gray-50 border border-t-0 rounded-b-lg shadow-inner p-4"
                          >
                            <div className="overflow-x-auto rounded-lg border border-brand-100 bg-white shadow-sm">
                              <table className="min-w-full border-collapse">
                                <thead className="bg-brand-100 text-gray-700 text-sm">
                                  <tr>
                                    <th className="p-2 text-left">Product</th>
                                    <th className="p-2 text-left">HSN</th>
                                    <th className="p-2 text-left">
                                      Manufacturer
                                    </th>
                                    <th className="p-2 text-left">Batch</th>
                                    <th className="p-2 text-left">Pack</th>
                                    <th className="p-2 text-left">Expiry</th>
                                    <th className="p-2 text-left">Qty</th>
                                    <th className="p-2 text-left">Rate</th>
                                    <th className="p-2 text-left">MRP</th>
                                    <th className="p-2 text-left">
                                      Discount %
                                    </th>
                                    <th className="p-2 text-left">Scheme</th>
                                    <th className="p-2 text-left">GST %</th>
                                    <th className="p-2 text-left">Amount</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {bill.items?.map((item) => (
                                    <tr
                                      key={
                                        item._id ||
                                        `${item.name}-${Math.random()}`
                                      }
                                      className="border-b text-sm hover:bg-gray-50"
                                    >
                                      <td className="p-2">{item.name}</td>
                                      <td className="p-2">{item.hsnCode}</td>
                                      <td className="p-2">
                                        {item.manufacturerName}
                                      </td>
                                      <td className="p-2">{item.batchNo}</td>
                                      <td className="p-2">{item.pack}</td>
                                      <td className="p-2">
                                        {item.expiryDate
                                          ? new Date(
                                              item.expiryDate
                                            ).toLocaleDateString()
                                          : "-"}
                                      </td>
                                      <td className="p-2">{item.qnty}</td>
                                      <td className="p-2">₹{item.rate}</td>
                                      <td className="p-2">
                                        ₹{item.retailPrice}
                                      </td>
                                      <td className="p-2">
                                        {item.discountPercent}%
                                      </td>
                                      <td className="p-2">{item.scheme}</td>
                                      <td className="p-2">
                                        {(item.cgstPercent || 0) +
                                          (item.sgstPercent || 0)}
                                        %
                                      </td>
                                      <td className="p-2 font-medium">
                                        ₹{item.amount}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </td>
                        </tr>
                      )}

                      {/* Add spacing after expanded row for clarity */}
                      {expanded[bill._id] && (
                        <tr>
                          <td colSpan="6">
                            <div className="h-4 bg-transparent"></div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="p-6 text-center text-gray-500">
                      No purchases found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {renderPagination()}
        </>
      )}
    </div>
  );
};

export default AllPurchases;
