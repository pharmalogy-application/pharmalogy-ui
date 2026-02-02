// src/pages/Billing/AllBills.jsx
import axios from "../../api/axiosInstance";
import React, { useEffect, useState, useCallback } from "react";
import {
  BiChevronDown,
  BiChevronRight,
  BiSearch,
  BiPrinter,
  BiEdit,
  BiSave,
  BiX,
  BiChevronLeft,
  BiChevronRight as BiChevronNext,
} from "react-icons/bi";
import { useNavigate } from "react-router-dom";
import { Loader } from "../../components";

const API_BASE = "/api";

const AllBills = () => {
  const [bills, setBills] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState({});
  const [selectedBill, setSelectedBill] = useState(null);
  const [editBillId, setEditBillId] = useState(null);
  const [editData, setEditData] = useState({});
  const [showCustom, setShowCustom] = useState(false);

  const [profitLoss, setProfitLoss] = useState({
    totalRevenue: 0,
    totalCost: 0,
    totalProfit: 0,
  });

  // Pagination
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  const navigate = useNavigate();

  /* ---------------- Fetch Bills ---------------- */
  const fetchBills = useCallback(
    async (pageToFetch = 1, searchTerm = "") => {
      try {
        setLoading(true);
        const { data } = await axios.get(`${API_BASE}/bills`, {
          params: { search: searchTerm, page: pageToFetch, limit },
          withCredentials: true,
        });
        setBills(data.bills || []);
        setPage(data.page || 1);
        setTotalPages(data.totalPages || 1);
      } catch (err) {
        console.error("Failed to fetch bills:", err);
      } finally {
        setLoading(false);
      }
    },
    [limit]
  );

  const fetchProfitLoss = async (startDate, endDate) => {
    try {
      const { data } = await axios.get(`${API_BASE}/bills/profit-loss`, {
        params: { startDate, endDate },
        withCredentials: true,
      });

      setProfitLoss((prev) => ({
        ...prev,
        totalRevenue: data.totalRevenue || 0,
        totalCost: data.totalCost || 0,
        totalProfit: data.totalProfit || 0,
      }));
    } catch (err) {
      console.error("Failed to fetch profit loss:", err);
    }
  };

  // Initial load
  useEffect(() => {
    fetchBills(1, "");
    fetchProfitLoss();
  }, [fetchBills]);

  // Debounced search
  useEffect(() => {
    const delay = setTimeout(() => fetchBills(1, search), 500);
    return () => clearTimeout(delay);
  }, [search, fetchBills]);

  const toggleExpand = (id) =>
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  /* ---------------- Pagination Controls ---------------- */
  const goToPage = (p) => {
    if (p >= 1 && p <= totalPages && p !== page) fetchBills(p, search);
  };

  const renderPagination = () => {
    if (totalPages <= 1) return null;

    const pagesToShow = [];
    const maxVisible = 5;
    let start = Math.max(1, page - Math.floor(maxVisible / 2));
    let end = Math.min(totalPages, start + maxVisible - 1);
    if (end - start < maxVisible - 1) start = Math.max(1, end - maxVisible + 1);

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

  /* ------------------- Edit Handlers ------------------- */
  const handleEdit = (bill) => {
    setEditBillId(bill._id);

    // Map bill.products into normalized editable shape expected by backend update
    const normalized = (bill.products || []).map((p) => ({
      // display & editable fields
      name: p.product?.name || p.name || "",
      quantitySold: Number(p.quantitySold || 0),
      // price: try to prefer pricePerUnit or price or product.pricePerUnit
      price: Number(
        p.pricePerUnit ??
          p.price ??
          p.unitPrice ??
          p.product?.pricePerUnit ??
          p.product?.price ??
          0
      ),
      discount: Number(p.discount ?? p.product?.discountPercentage ?? 0),
      gst: Number(p.gst ?? p.product?.gstPercentage ?? 0),
      batchNumber: p.batchNumber || p.product?.batchNumber || "",
      expiryDate: p.expiryDate
        ? p.expiryDate.split("T")[0]
        : p.product?.expiryDate
        ? p.product.expiryDate.split("T")[0]
        : "",
    }));

    setEditData({
      ...bill,
      billingDate: bill.billingDate
        ? bill.billingDate.split("T")[0]
        : new Date().toISOString().split("T")[0],
      products: normalized,
    });

    setExpanded((prev) => ({ ...prev, [bill._id]: true }));
  };

  const cancelEdit = () => {
    setEditBillId(null);
    setEditData({});
  };

  const updateProductField = (index, field, value) => {
    setEditData((prev) => {
      const updated = [...(prev.products || [])];
      updated[index] = { ...updated[index], [field]: value };

      // normalize numeric fields
      updated[index].quantitySold = Number(updated[index].quantitySold || 0);
      updated[index].price = Number(updated[index].price || 0);
      updated[index].discount = Number(updated[index].discount || 0);
      updated[index].gst = Number(updated[index].gst || 0);

      return { ...prev, products: updated };
    });
  };

  const saveBillChanges = async () => {
    try {
      const bill = editData;

      // compute total using price * quantity * (1 - discount)
      const totalAmount = (bill.products || []).reduce(
        (sum, p) =>
          sum +
          Number(p.price || 0) *
            Number(p.quantitySold || 0) *
            (1 - Number(p.discount || 0) / 100),
        0
      );

      const payload = {
        prescribingDoctor: bill.prescribingDoctor,
        paymentMode: bill.paymentMode,
        billingDate: bill.billingDate,
        totalAmount,
        products: (bill.products || []).map((p) => ({
          name: p.name,
          quantitySold: Number(p.quantitySold),
          price: Number(p.price),
          discount: Number(p.discount),
          gst: Number(p.gst),
          batchNumber: p.batchNumber,
          expiryDate: p.expiryDate,
        })),
      };

      await axios.put(`${API_BASE}/bills/${bill._id}`, payload, {
        withCredentials: true,
      });

      alert("✅ Bill updated successfully!");
      cancelEdit();
      fetchBills(page, search);
    } catch (err) {
      console.error("Failed to update bill:", err);
      alert(err?.response?.data?.message || "Update failed");
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <span className="text-2xl font-semibold text-brand-700">Bills</span>
          <div className="flex items-center gap-2 border rounded-lg px-2 py-1 mt-2">
            <input
              type="text"
              placeholder="Search by customer, doctor, or product..."
              className="rounded-lg p-1 outline-none flex-1"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <BiSearch className="size-5 text-gray-500" />
          </div>
        </div>
        <button
          onClick={() => navigate("/billing")}
          className="px-4 py-2 rounded-lg bg-brand-600 text-white hover:bg-brand-700 shadow"
        >
          + Create Bill
        </button>
      </div>

      {/* Loader or Table */}
      {loading ? (
        <div className="mt-6 flex justify-center items-center h-64">
          <Loader />
        </div>
      ) : (
        <>
          {/* PROFIT LOSS SUMMARY */}
          {/* PROFIT LOSS SUMMARY + FILTERS */}
          {/* PROFIT LOSS SUMMARY + MODERN FILTER UI */}
          <div className="mt-6 p-4 border rounded-xl bg-white shadow-md">
            <div className="flex items-center justify-between">
              <div className="text-lg font-bold text-brand-700">
                Profit / Loss Summary
              </div>

              {/* MODE SWITCH */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const today = new Date().toISOString().split("T")[0];
                    setShowCustom(false);
                    fetchProfitLoss(today, today);
                  }}
                  className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                    !showCustom
                      ? "bg-brand-600 text-white shadow"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  Today
                </button>

                <button
                  onClick={() => setShowCustom((prev) => !prev)}
                  className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                    showCustom
                      ? "bg-brand-600 text-white shadow"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  Custom
                </button>
              </div>
            </div>

            {/* ANIMATED COLLAPSIBLE DATE UI */}
            <div
              className={`transition-all duration-300 overflow-hidden ${
                showCustom ? "max-h-40 mt-4" : "max-h-0"
              }`}
            >
              <div className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg border mt-3">
                <input
                  type="date"
                  className="border rounded p-2 text-sm flex-1"
                  value={profitLoss.startDate || ""}
                  onChange={(e) =>
                    setProfitLoss((prev) => ({
                      ...prev,
                      startDate: e.target.value,
                    }))
                  }
                />
                <span className="font-medium text-gray-500">to</span>
                <input
                  type="date"
                  className="border rounded p-2 text-sm flex-1"
                  value={profitLoss.endDate || ""}
                  onChange={(e) =>
                    setProfitLoss((prev) => ({
                      ...prev,
                      endDate: e.target.value,
                    }))
                  }
                />

                <button
                  onClick={() =>
                    fetchProfitLoss(profitLoss.startDate, profitLoss.endDate)
                  }
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
                >
                  Apply
                </button>

                <button
                  onClick={() => {
                    setProfitLoss({
                      startDate: "",
                      endDate: "",
                      totalRevenue: 0,
                      totalCost: 0,
                      totalProfit: 0,
                    });
                    setShowCustom(false);
                    fetchProfitLoss();
                  }}
                  className="px-4 py-2 bg-gray-200 text-sm rounded-lg hover:bg-gray-300"
                >
                  Clear
                </button>
              </div>
            </div>

            {/* SUMMARY VALUES */}
            <div className="flex gap-10 mt-4 text-sm font-semibold">
              <div className="text-blue-700">
                Revenue: ₹ {profitLoss.totalRevenue.toFixed(2)}
              </div>
              <div className="text-orange-700">
                Cost: ₹ {profitLoss.totalCost.toFixed(2)}
              </div>
              <div
                className={`${
                  profitLoss.totalProfit > 0
                    ? "text-green-600"
                    : profitLoss.totalProfit < 0
                    ? "text-red-600"
                    : "text-gray-600"
                }`}
              >
                Profit: ₹ {profitLoss.totalProfit.toFixed(2)}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto mt-6 w-full">
            <table className="w-full border-collapse table-auto">
              <thead className="bg-brand-100">
                <tr>
                  <th className="p-3 w-10"></th>
                  <th className="p-3 text-left">Customer</th>
                  <th className="p-3 text-left">Doctor</th>
                  <th className="p-3 text-left">Payment Mode</th>
                  <th className="p-3 text-left">Created</th>
                  <th className="p-3 text-left">Total</th>
                  <th className="p-3 text-left">Profit</th>

                  <th className="p-3 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {bills.length > 0 ? (
                  bills.map((bill) => {
                    const isEditing = editBillId === bill._id;
                    const data = isEditing ? editData : bill;

                    return (
                      <React.Fragment key={bill._id}>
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
                          <td className="p-3">{bill.customer?.name || "-"}</td>
                          <td className="p-3">
                            {bill.prescribingDoctor || "-"}
                          </td>
                          <td className="p-3">{bill.paymentMode || "-"}</td>
                          <td className="p-3">
                            {bill.billingDate
                              ? new Date(bill.billingDate).toLocaleString()
                              : bill.createdAt
                              ? new Date(bill.createdAt).toLocaleString()
                              : "-"}
                          </td>

                          <td className="p-3 font-semibold">
                            ₹{Number(bill.totalAmount || 0).toFixed(2)}
                          </td>
                          <td
                            className={`p-3 font-semibold ${
                              Number(bill.totalProfit) > 0
                                ? "text-green-600"
                                : "text-red-600"
                            }`}
                          >
                            ₹{Number(bill.totalProfit || 0).toFixed(2)}
                          </td>

                          <td className="p-3 flex gap-2">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleEdit(bill);
                              }}
                              className="px-2 py-1 text-sm bg-blue-100 text-blue-600 rounded hover:bg-blue-200 flex items-center gap-1"
                            >
                              <BiEdit /> Edit
                            </button>
                            {bill.billFileUrl && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedBill(bill);
                                }}
                                className="px-2 py-1 text-sm bg-brand-600 text-white rounded hover:bg-brand-700 flex items-center gap-1"
                              >
                                <BiPrinter /> View
                              </button>
                            )}
                          </td>
                        </tr>

                        {expanded[bill._id] && (
                          <>
                            <tr>
                              <td
                                colSpan="10"
                                className="bg-gray-50 border border-t-0 rounded-b-lg shadow-inner p-4"
                              >
                                {isEditing && (
                                  <div className="mb-4">
                                    <label className="text-sm font-medium">
                                      Billing Date
                                    </label>
                                    <input
                                      type="date"
                                      className="border rounded p-2 ml-2"
                                      value={editData.billingDate || ""}
                                      onChange={(e) =>
                                        setEditData((prev) => ({
                                          ...prev,
                                          billingDate: e.target.value,
                                        }))
                                      }
                                    />
                                  </div>
                                )}

                                <div className="overflow-x-auto rounded-lg border border-brand-100 bg-white shadow-sm">
                                  <table className="min-w-full border-collapse">
                                    <thead className="bg-brand-100 text-gray-700 text-sm">
                                      <tr>
                                        <th className="p-2 text-left">
                                          Product
                                        </th>
                                        <th className="p-2 text-left">
                                          Qty Sold
                                        </th>
                                        <th className="p-2 text-left">Rate</th>
                                        <th className="p-2 text-left">
                                          Unit MRP
                                        </th>
                                        <th className="p-2 text-left">MRP</th>
                                        <th className="p-2 text-left">Disc%</th>
                                        <th className="p-2 text-left">GST%</th>
                                        <th className="p-2 text-left">Batch</th>
                                        <th className="p-2 text-left">
                                          Expiry
                                        </th>
                                      </tr>
                                    </thead>

                                    <tbody>
                                      {(data.products || []).map((p, i) => (
                                        <tr
                                          key={i}
                                          className="border-b text-sm hover:bg-gray-50"
                                        >
                                          {/* ===================== EDIT MODE ===================== */}
                                          {isEditing ? (
                                            <>
                                              {/* Product */}
                                              <td className="p-2">
                                                <input
                                                  className="border rounded p-1 w-full"
                                                  value={p.name || ""}
                                                  onChange={(e) =>
                                                    updateProductField(
                                                      i,
                                                      "name",
                                                      e.target.value
                                                    )
                                                  }
                                                />
                                              </td>

                                              {/* Qty Sold */}
                                              <td className="p-2 w-20">
                                                <input
                                                  type="number"
                                                  className="border rounded p-1 w-full text-center"
                                                  value={p.quantitySold}
                                                  onChange={(e) =>
                                                    updateProductField(
                                                      i,
                                                      "quantitySold",
                                                      Number(e.target.value)
                                                    )
                                                  }
                                                />
                                              </td>

                                              {/* Rate */}
                                              <td className="p-2 w-24">
                                                <input
                                                  type="number"
                                                  className="border rounded p-1 w-full text-center"
                                                  value={p.price}
                                                  onChange={(e) =>
                                                    updateProductField(
                                                      i,
                                                      "price",
                                                      Number(e.target.value)
                                                    )
                                                  }
                                                />
                                              </td>

                                              {/* Unit MRP */}
                                              <td className="p-2">
                                                ₹
                                                {Number(p.price || 0).toFixed(
                                                  2
                                                )}
                                              </td>

                                              {/* MRP */}
                                              <td className="p-2">
                                                ₹
                                                {(
                                                  Number(p.price || 0) *
                                                  Number(p.quantitySold || 0)
                                                ).toFixed(2)}
                                              </td>

                                              {/* Disc */}
                                              <td className="p-2 w-20">
                                                <input
                                                  type="number"
                                                  className="border rounded p-1 w-full text-center"
                                                  value={p.discount}
                                                  onChange={(e) =>
                                                    updateProductField(
                                                      i,
                                                      "discount",
                                                      Number(e.target.value)
                                                    )
                                                  }
                                                />
                                              </td>

                                              {/* GST */}
                                              <td className="p-2 w-20">
                                                <input
                                                  type="number"
                                                  className="border rounded p-1 w-full text-center"
                                                  value={p.gst}
                                                  onChange={(e) =>
                                                    updateProductField(
                                                      i,
                                                      "gst",
                                                      Number(e.target.value)
                                                    )
                                                  }
                                                />
                                              </td>

                                              {/* Batch */}
                                              <td className="p-2">
                                                <input
                                                  className="border rounded p-1 w-full"
                                                  value={p.batchNumber}
                                                  onChange={(e) =>
                                                    updateProductField(
                                                      i,
                                                      "batchNumber",
                                                      e.target.value
                                                    )
                                                  }
                                                />
                                              </td>

                                              {/* Expiry */}
                                              <td className="p-2">
                                                <input
                                                  type="date"
                                                  className="border rounded p-1 w-full"
                                                  value={p.expiryDate || ""}
                                                  onChange={(e) =>
                                                    updateProductField(
                                                      i,
                                                      "expiryDate",
                                                      e.target.value
                                                    )
                                                  }
                                                />
                                              </td>
                                            </>
                                          ) : (
                                            /* ===================== VIEW MODE ===================== */
                                            <>
                                              <td className="p-2">
                                                {p.name ||
                                                  p.product?.name ||
                                                  "-"}
                                              </td>

                                              <td className="p-2">
                                                {p.quantitySold} Units
                                              </td>

                                              <td className="p-2">
                                                ₹
                                                {Number(
                                                  p.price ?? p.unitPrice ?? 0
                                                ).toFixed(2)}
                                              </td>

                                              <td className="p-2">
                                                ₹
                                                {Number(
                                                  p.price ?? p.unitPrice ?? 0
                                                ).toFixed(2)}
                                              </td>

                                              <td className="p-2">
                                                ₹
                                                {(
                                                  (p.price ||
                                                    p.unitPrice ||
                                                    p.product?.price ||
                                                    0) * (p.quantitySold || 0)
                                                ).toFixed(2)}
                                              </td>

                                              <td className="p-2">
                                                {p.discount ??
                                                  p.product?.discount ??
                                                  0}
                                                %
                                              </td>

                                              <td className="p-2">
                                                {p.gst ?? p.product?.gst ?? 0}%
                                              </td>

                                              <td className="p-2">
                                                {p.batchNumber ?? "-"}
                                              </td>

                                              <td className="p-2">
                                                {p.expiryDate
                                                  ? new Date(
                                                      p.expiryDate
                                                    ).toLocaleDateString()
                                                  : p.product?.expiryDate
                                                  ? new Date(
                                                      p.product.expiryDate
                                                    ).toLocaleDateString()
                                                  : "-"}
                                              </td>
                                            </>
                                          )}
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>

                                {isEditing && (
                                  <div className="flex justify-end gap-3 mt-4">
                                    <button
                                      onClick={cancelEdit}
                                      className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300 flex items-center gap-1"
                                    >
                                      <BiX /> Cancel
                                    </button>
                                    <button
                                      onClick={saveBillChanges}
                                      className="px-4 py-2 bg-brand-600 text-white rounded hover:bg-brand-700 flex items-center gap-1"
                                    >
                                      <BiSave /> Save Changes
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>

                            {/* Separation gap */}
                            <tr>
                              <td colSpan="7">
                                <div className="h-4 bg-transparent"></div>
                              </td>
                            </tr>
                          </>
                        )}
                      </React.Fragment>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="7" className="p-6 text-center text-gray-500">
                      No bills found.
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

      {/* PDF Viewer */}
      {selectedBill && (
        <BillViewerModal
          bill={selectedBill}
          onClose={() => setSelectedBill(null)}
        />
      )}
    </div>
  );
};

export default AllBills;

/* -------------------------------------------
   Bill PDF Viewer Modal
------------------------------------------- */
function BillViewerModal({ bill, onClose }) {
  const handlePrint = () => {
    const iframe = document.getElementById("bill-iframe");
    iframe?.contentWindow?.focus();
    iframe?.contentWindow?.print();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white w-[90%] h-[90%] rounded-lg shadow-lg flex flex-col">
        <div className="flex justify-between items-center p-3 border-b">
          <h2 className="text-lg font-semibold">
            Bill — {bill.customer?.name || "Unknown"}
          </h2>
          <div className="flex gap-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1 flex items-center gap-1 bg-brand-600 text-white rounded hover:bg-brand-700 text-sm"
            >
              <BiPrinter /> Print
            </button>
            <button
              onClick={onClose}
              className="px-3 py-1 bg-gray-200 rounded hover:bg-gray-300 text-sm"
            >
              Close
            </button>
          </div>
        </div>
        <iframe
          id="bill-iframe"
          src={bill.billFileUrl}
          title="Bill PDF"
          className="flex-1 w-full rounded-b-lg"
        />
      </div>
    </div>
  );
}
