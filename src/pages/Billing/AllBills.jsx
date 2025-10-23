// src/pages/AllBills.jsx
import axios from "axios";
import { useEffect, useState, useCallback } from "react";
import {
  BiChevronDown,
  BiChevronRight,
  BiSearch,
  BiPrinter,
} from "react-icons/bi";
import { Loader } from "../../components";
import CreateBillModal from "./CreateBillModal";

const API_BASE = "/api";

const AllBills = () => {
  const [bills, setBills] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState({});
  const [selectedBill, setSelectedBill] = useState(null);

  const [showCreate, setShowCreate] = useState(false);

  // debounce search
  useEffect(() => {
    const delay = setTimeout(() => {
      fetchBills(search);
    }, 500);
    return () => clearTimeout(delay);
  }, [search]);

  const fetchBills = useCallback(async (searchTerm = "") => {
    try {
      setLoading(true);
      const { data } = await axios.get(
        `${API_BASE}/bills?search=${encodeURIComponent(searchTerm)}`,
        { withCredentials: true }
      );
      setBills(data.bills || []);
    } catch (err) {
      console.error("Failed to fetch bills:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBills();
  }, [fetchBills]);

  const toggleExpand = (id) =>
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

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
          onClick={() => setShowCreate(true)}
          className="px-4 py-2 rounded-lg bg-brand-600 text-white hover:bg-brand-700 shadow"
        >
          + Create Bill
        </button>
      </div>

      {/* Loader or Table */}
      {loading ? (
        <div className="mt-6">
          <Loader />
        </div>
      ) : (
        <div className="overflow-x-auto mt-6 w-full">
          <table className="w-full border-collapse table-auto">
            <thead className="bg-brand-100">
              <tr>
                <th className="p-3 w-10"></th>
                <th className="p-3 text-left">Customer</th>
                <th className="p-3 text-left">Doctor</th>
                <th className="p-3 text-left">Payment Mode</th>
                <th className="p-3 text-left">Bill Type</th>
                <th className="p-3 text-left">Created</th>
                <th className="p-3 text-left">Total Amount</th>
                <th className="p-3 text-left">Bill</th>
              </tr>
            </thead>
            <tbody>
              {bills.map((bill) => (
                <>
                  <tr
                    key={bill._id}
                    className="border-b hover:bg-gray-50 cursor-pointer"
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
                    <td className="p-3">{bill.prescribingDoctor || "-"}</td>
                    <td className="p-3">{bill.paymentMode || "-"}</td>
                    <td className="p-3">
                      <span className="px-2 py-1 text-xs font-medium rounded bg-brand-50 text-brand-700">
                        {bill.billType || "-"}
                      </span>
                    </td>
                    <td className="p-3">
                      {bill.createdAt
                        ? new Date(bill.createdAt).toLocaleString()
                        : "-"}
                    </td>
                    <td className="p-3 font-semibold">
                      ₹{Number(bill.totalAmount || 0).toFixed(2)}
                    </td>
                    <td className="p-3">
                      {bill.billFileUrl ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedBill(bill);
                          }}
                          className="px-3 py-1 bg-brand-600 text-white rounded hover:bg-brand-700 text-sm"
                        >
                          View Bill
                        </button>
                      ) : (
                        <span className="text-gray-400 text-sm">N/A</span>
                      )}
                    </td>
                  </tr>

                  {expanded[bill._id] && (
                    <tr>
                      <td colSpan="8" className="bg-gray-50 p-4">
                        <div className="overflow-x-auto">
                          <table className="min-w-full border table-auto">
                            <thead className="bg-gray-100">
                              <tr>
                                <th className="p-2 text-left">Product</th>
                                <th className="p-2 text-left">Batch No</th>
                                <th className="p-2 text-left">Qty Sold</th>
                                <th className="p-2 text-left">Unit Price</th>
                                <th className="p-2 text-left">Total</th>
                                <th className="p-2 text-left">GST %</th>
                                <th className="p-2 text-left">Expiry</th>
                              </tr>
                            </thead>
                            <tbody>
                              {bill.products?.map((p, idx) => (
                                <tr key={idx} className="border-b">
                                  <td className="p-2">
                                    {p.product?.name}{" "}
                                    {p.custom && (
                                      <span className="ml-1 text-xs text-gray-500">
                                        (Custom)
                                      </span>
                                    )}
                                    {p.fromMaster && (
                                      <span className="ml-1 text-xs text-blue-500">
                                        (Master)
                                      </span>
                                    )}
                                  </td>
                                  <td className="p-2">
                                    {p.product?.batchNumber || "-"}
                                  </td>
                                  <td className="p-2">{p.quantitySold}</td>
                                  <td className="p-2">₹{p.unitPrice}</td>
                                  <td className="p-2 font-medium">
                                    ₹{p.totalPrice}
                                  </td>
                                  <td className="p-2">
                                    {p.product?.gstPercentage || 0}%
                                  </td>
                                  <td className="p-2">
                                    {p.product?.expiryDate
                                      ? new Date(
                                          p.product.expiryDate
                                        ).toLocaleDateString()
                                      : "-"}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>

                          {/* warnings */}
                          {bill.warnings?.length > 0 && (
                            <div className="mt-3 bg-yellow-50 border border-yellow-200 text-yellow-800 p-3 rounded">
                              <p className="font-medium mb-1">Warnings:</p>
                              <ul className="list-disc pl-5 text-sm space-y-1">
                                {bill.warnings.map((w, i) => (
                                  <li key={i}>{w}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}

              {bills.length === 0 && (
                <tr>
                  <td colSpan="8" className="p-6 text-center text-gray-500">
                    No bills found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* creation modal */}
      {showCreate && (
        <CreateBillModal
          onClose={() => setShowCreate(false)}
          onBillCreated={() => {
            setShowCreate(false);
            fetchBills();
          }}
        />
      )}

      {/* Bill PDF Modal */}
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
