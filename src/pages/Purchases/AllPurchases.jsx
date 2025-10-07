// src/pages/AllPurchases.jsx
import axios from "axios";
import { useEffect, useState } from "react";
import {
  BiChevronDown,
  BiChevronRight,
  BiSearch,
  BiPlusCircle,
} from "react-icons/bi";
import CsvMapper from "./CsvMapper";
import { Loader } from "../../components";

const API_BASE = "/api";

const AllPurchases = () => {
  const [bills, setBills] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploadSummary, setUploadSummary] = useState(null);
  const [expanded, setExpanded] = useState({});
  const [showAddModal, setShowAddModal] = useState(false);

  const fetchBills = async () => {
    try {
      setLoading(true);
      const { data } = await axios.get(`${API_BASE}/purchase-bills`, {
        withCredentials: true,
      });
      setBills(data.bills || []);
    } catch (err) {
      console.error("Failed to fetch purchase bills:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBills();
  }, []);

  const toggleExpand = (id) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filtered = bills.filter((bill) => {
    const q = search.toLowerCase();
    const matchBill =
      (bill.supplierName || "").toLowerCase().includes(q) ||
      (bill.invoiceNumber || "").toLowerCase().includes(q);
    const matchItems = bill.items?.some((item) =>
      (item.name || "").toLowerCase().includes(q)
    );
    return matchBill || matchItems;
  });

  return (
    <div>
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <span className="text-2xl font-semibold text-brand-700">
            Purchase Bills
          </span>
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
          {/* CSV Upload */}
          <CsvMapper
            onComplete={(summary) => {
              // summary is whatever backend returned (res.data)
              setUploadSummary(summary);
              // refresh table after import
              fetchBills();
            }}
          />

          {/* Add Bill Manually */}
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 flex items-center gap-2 rounded-lg bg-brand-600 text-white hover:bg-brand-700 shadow"
          >
            <BiPlusCircle /> Add Bill
          </button>
        </div>
      </div>

      {/* Upload Summary (handles both old and new response shapes) */}
      {uploadSummary && (
        <div className="mt-4 p-4 rounded bg-green-50 border border-green-200 text-green-800">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-medium">
                {uploadSummary.message || "CSV Import Result"}
              </p>

              {/* New-style response: has purchaseBill */}
              {uploadSummary.purchaseBill ? (
                <div className="mt-2">
                  <p className="text-sm">
                    <strong>Supplier:</strong>{" "}
                    {uploadSummary.purchaseBill.supplierName || "-"}
                  </p>
                  <p className="text-sm">
                    <strong>Total Amount:</strong> ₹
                    {Number(
                      uploadSummary.purchaseBill.totalAmount || 0
                    ).toFixed(2)}
                  </p>
                  <p className="text-sm">
                    <strong>Items:</strong>{" "}
                    {uploadSummary.purchaseBill.items?.length ?? 0}
                  </p>

                  {/* show first few items */}
                  {uploadSummary.purchaseBill.items?.length > 0 && (
                    <div className="mt-3 text-sm">
                      <div className="font-medium mb-1">
                        Imported items (preview)
                      </div>
                      <ul className="list-disc pl-5 space-y-1">
                        {uploadSummary.purchaseBill.items
                          .slice(0, 6)
                          .map((it) => (
                            <li key={it._id || `${it.name}-${Math.random()}`}>
                              {it.name} — {it.qnty} × ₹{it.rate} = ₹{it.amount}
                            </li>
                          ))}
                        {uploadSummary.purchaseBill.items.length > 6 && (
                          <li className="text-gray-600">and more...</li>
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                // Old-style response: productsAdded / purchaseBillsAdded / failedCount
                <div className="mt-2 text-sm">
                  <p>
                    <strong>Products Added:</strong>{" "}
                    {uploadSummary.productsAdded ??
                      uploadSummary.purchaseBillsAdded ??
                      0}
                  </p>
                  <p>
                    <strong>Purchase Bills Added:</strong>{" "}
                    {uploadSummary.purchaseBillsAdded ?? 0}
                  </p>
                  <p>
                    <strong>Failed Rows:</strong>{" "}
                    {uploadSummary.failedCount ?? 0}
                  </p>

                  {/* if detailed failed array exists, show a short preview */}
                  {Array.isArray(uploadSummary.failed) &&
                    uploadSummary.failed.length > 0 && (
                      <div className="mt-2">
                        <div className="font-medium">
                          Failed rows (preview):
                        </div>
                        <ul className="list-disc pl-5 text-sm">
                          {uploadSummary.failed.slice(0, 5).map((f, i) => (
                            <li key={i} className="text-sm text-red-700">
                              Row {i + 1}: {f.error || "unknown error"}
                            </li>
                          ))}
                          {uploadSummary.failed.length > 5 && (
                            <li className="text-gray-600">and more...</li>
                          )}
                        </ul>
                      </div>
                    )}
                </div>
              )}
            </div>

            {/* dismiss */}
            <div>
              <button
                onClick={() => setUploadSummary(null)}
                className="px-3 py-1 bg-white border rounded hover:bg-gray-50"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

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
                <th className="p-3 text-left">Supplier</th>
                <th className="p-3 text-left">Invoice</th>
                <th className="p-3 text-left">Purchased Date</th>
                <th className="p-3 text-left">Status</th>
                <th className="p-3 text-left">Total Amount</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((bill) => (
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
                    <td className="p-3">{bill.supplierName}</td>
                    <td className="p-3">{bill.invoiceNumber}</td>
                    <td className="p-3">
                      {bill.purchasedDate
                        ? new Date(bill.purchasedDate).toLocaleDateString()
                        : "-"}
                    </td>
                    <td className="p-3">{bill.paymentStatus}</td>
                    <td className="p-3 font-semibold">
                      ₹{Number(bill.totalAmount || 0).toFixed(2)}
                    </td>
                  </tr>

                  {expanded[bill._id] && (
                    <tr>
                      <td colSpan="6" className="bg-gray-50 p-4">
                        <div className="overflow-x-auto">
                          <table className="min-w-full border table-auto">
                            <thead className="bg-brand-100">
                              <tr>
                                <th className="p-2 text-left">Product</th>
                                <th className="p-2 text-left">HSN No.</th>
                                <th className="p-2 text-left">Manufacturer</th>
                                <th className="p-2 text-left">Batch</th>
                                <th className="p-2 text-left">Pack</th>
                                <th className="p-2 text-left">Qty</th>
                                <th className="p-2 text-left">Rate</th>
                                <th className="p-2 text-left">MRP</th>
                                <th className="p-2 text-left">Discount %</th>
                                <th className="p-2 text-left">Scheme</th>
                                <th className="p-2 text-left">
                                  IGST % (CGST + SGST)
                                </th>
                                <th className="p-2 text-left">Amount</th>
                                <th className="p-2 text-left">Expiry</th>
                              </tr>
                            </thead>
                            <tbody>
                              {bill.items?.map((item) => (
                                <tr
                                  key={
                                    item._id || `${item.name}-${Math.random()}`
                                  }
                                  className="border-b"
                                >
                                  <td className="p-2">{item.name}</td>
                                  <td className="p-2">{item.hsnCode}</td>
                                  <td className="p-2">
                                    {item.manufacturerName}
                                  </td>
                                  <td className="p-2">{item.batchNo}</td>
                                  <td className="p-2">{item.pack}</td>
                                  <td className="p-2">{item.qnty}</td>
                                  <td className="p-2">₹{item.rate}</td>
                                  <td className="p-2">₹{item.retailPrice}</td>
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
                                  <td className="p-2">
                                    {item.expiryDate
                                      ? new Date(
                                          item.expiryDate
                                        ).toLocaleDateString()
                                      : "-"}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan="6" className="p-6 text-center text-gray-500">
                    No purchases found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {showAddModal && (
        <AddBillModal
          onClose={() => setShowAddModal(false)}
          onBillAdded={fetchBills}
        />
      )}
    </div>
  );
};

export default AllPurchases;

/* -------------------------
   Modal for Manual Add Bill
   (unchanged from your existing full implementation,
    but included here so this file is self-contained)
--------------------------*/
function AddBillModal({ onClose, onBillAdded }) {
  const [saving, setSaving] = useState(false);
  const [bill, setBill] = useState({
    supplierName: "",
    invoiceNumber: "",
    purchasedDate: new Date().toISOString().split("T")[0],
    paymentStatus: "PENDING",
    items: [],
  });

  const [item, setItem] = useState({
    name: "",
    hsnCode: "",
    manufacturerName: "",
    batchNo: "",
    pack: "",
    qnty: "",
    rate: "",
    retailPrice: "",
    discountPercent: "",
    scheme: "",
    cgstPercent: "",
    sgstPercent: "",
    expiryDate: "",
  });

  const addItem = () => {
    if (!item.name || !item.qnty || !item.rate) {
      alert("Fill required fields: Product, Quantity, Rate");
      return;
    }
    setBill((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          ...item,
          qnty: +item.qnty,
          rate: +item.rate,
          retailPrice: +item.retailPrice || 0,
          discountPercent: +item.discountPercent || 0,
          cgstPercent: +item.cgstPercent || 0,
          sgstPercent: +item.sgstPercent || 0,
          amount: (+item.qnty || 0) * (+item.rate || 0),
        },
      ],
    }));
    setItem({
      name: "",
      hsnCode: "",
      manufacturerName: "",
      batchNo: "",
      pack: "",
      qnty: "",
      rate: "",
      retailPrice: "",
      discountPercent: "",
      scheme: "",
      cgstPercent: "",
      sgstPercent: "",
      expiryDate: "",
    });
  };

  const saveBill = async () => {
    try {
      setSaving(true);
      const res = await axios.post("/api/purchase-bills/add", bill, {
        withCredentials: true,
      });
      onBillAdded(res.data);
      onClose();
    } catch (err) {
      console.error("Failed to save bill:", err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <h3 className="text-xl font-semibold mb-4">Add Bill</h3>

        {saving && (
          <div className="mb-3">
            <Loader />
          </div>
        )}

        {/* Bill-level fields */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="flex flex-col">
            <label className="text-sm font-medium mb-1">Supplier Name</label>
            <input
              className="border rounded p-2"
              value={bill.supplierName}
              onChange={(e) =>
                setBill({ ...bill, supplierName: e.target.value })
              }
            />
          </div>
          <div className="flex flex-col">
            <label className="text-sm font-medium mb-1">Invoice Number</label>
            <input
              className="border rounded p-2"
              value={bill.invoiceNumber}
              onChange={(e) =>
                setBill({ ...bill, invoiceNumber: e.target.value })
              }
            />
          </div>
          <div className="flex flex-col">
            <label className="text-sm font-medium mb-1">Purchased Date</label>
            <input
              type="date"
              className="border rounded p-2"
              value={bill.purchasedDate}
              onChange={(e) =>
                setBill({ ...bill, purchasedDate: e.target.value })
              }
            />
          </div>
          <div className="flex flex-col">
            <label className="text-sm font-medium mb-1">Payment Status</label>
            <select
              className="border rounded p-2"
              value={bill.paymentStatus}
              onChange={(e) =>
                setBill({ ...bill, paymentStatus: e.target.value })
              }
            >
              <option value="PENDING">PENDING</option>
              <option value="PAID">PAID</option>
            </select>
          </div>
        </div>

        {/* Item entry */}
        <div className="border rounded p-4 mb-4">
          <h4 className="font-medium mb-2">Add Item</h4>
          <div className="grid grid-cols-2 gap-2">
            {[
              ["Product Name", "name"],
              ["HSN Code", "hsnCode"],
              ["Manufacturer", "manufacturerName"],
              ["Batch No", "batchNo"],
              ["Pack", "pack"],
              ["Quantity", "qnty", "number"],
              ["Rate (Cost)", "rate", "number"],
              ["Retail Price (MRP)", "retailPrice", "number"],
              ["Discount %", "discountPercent", "number"],
              ["Scheme", "scheme"],
              ["CGST %", "cgstPercent", "number"],
              ["SGST %", "sgstPercent", "number"],
              ["Expiry Date", "expiryDate", "date"],
            ].map(([label, field, type = "text"]) => (
              <div className="flex flex-col" key={field}>
                <label className="text-sm font-medium mb-1">{label}</label>
                <input
                  type={type}
                  className="border p-2 rounded"
                  value={item[field]}
                  onChange={(e) =>
                    setItem({ ...item, [field]: e.target.value })
                  }
                />
              </div>
            ))}
          </div>
          <button
            onClick={addItem}
            className="mt-3 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
          >
            Add Item
          </button>
        </div>

        {/* Preview Items */}
        {bill.items.length > 0 && (
          <div className="mb-4">
            <h4 className="font-medium mb-2">Items Added</h4>
            <ul className="list-disc pl-6 text-sm">
              {bill.items.map((i, idx) => (
                <li key={idx}>
                  {i.name} — {i.qnty} × ₹{i.rate} = ₹{i.amount}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded bg-gray-200 hover:bg-gray-300"
          >
            Cancel
          </button>
          <button
            onClick={saveBill}
            disabled={saving}
            className="px-4 py-2 rounded bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Bill"}
          </button>
        </div>
      </div>
    </div>
  );
}
