// src/pages/Purchases/AllPurchases.jsx
import axios from "../../api/axiosInstance";
import React, { Fragment, useCallback, useEffect, useState } from "react";
import {
  BiChevronDown,
  BiChevronRight,
  BiSearch,
  BiPlusCircle,
  BiChevronLeft,
  BiChevronRight as BiChevronNext,
  BiEdit,
  BiSave,
  BiX,
} from "react-icons/bi";
import { useNavigate } from "react-router-dom";
import CsvMapper from "./CsvMapper";
import { Loader } from "../../components";

const API_BASE = "/api";

const AllPurchases = () => {
  const navigate = useNavigate();
  const [bills, setBills] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploadSummary, setUploadSummary] = useState(null);
  const [expanded, setExpanded] = useState({});

  const [editBillId, setEditBillId] = useState(null);
  const [editData, setEditData] = useState({});

  // Pagination
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  const [deleteModal, setDeleteModal] = useState({ open: false, id: null });

  /* ---------------- delete handlers ---------------- */
  const openDeleteModal = (id, e) => {
    if (e) e.stopPropagation();
    setDeleteModal({ open: true, id });
  };
  const closeDeleteModal = () => setDeleteModal({ open: false, id: null });

  const confirmDelete = async () => {
    const { id } = deleteModal;
    if (!id) return;
    try {
      setLoading(true);
      await axios.delete(`${API_BASE}/purchase-bills/${id}`, {
        withCredentials: true,
      });
      alert("✅ Purchase bill deleted successfully!");
      closeDeleteModal();
      fetchBills(page, search);
    } catch (err) {
      console.error("Failed to delete purchase bill:", err);
      alert(err?.response?.data?.message || "Delete failed");
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- Fetch Bills ---------------- */
  const fetchBills = useCallback(
    async (pageToFetch = 1, searchTerm = "") => {
      try {
        setLoading(true);
        const { data } = await axios.get(`${API_BASE}/purchase-bills`, {
          params: { search: searchTerm, page: pageToFetch, limit },
          withCredentials: true,
        });
        setBills(data.bills || []);
        setPage(data.currentPage || data.page || 1);
        setTotalPages(data.totalPages || 1);
      } catch (err) {
        console.error("Failed to fetch purchase bills:", err);
        setBills([]);
      } finally {
        setLoading(false);
      }
    },
    [limit]
  );

  useEffect(() => {
    fetchBills(1, "");
  }, [fetchBills]);

  useEffect(() => {
    const t = setTimeout(() => fetchBills(1, search), 500);
    return () => clearTimeout(t);
  }, [search, fetchBills]);

  const toggleExpand = (id) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  /* ---------------- Pagination ---------------- */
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

  /* ---------------- Edit ---------------- */
  /* ---------------- Edit ---------------- */
  const handleEdit = (bill, e) => {
    if (e) e.stopPropagation();
    setEditBillId(bill._id);

    /*  helper – read value from item first, fall back to product  */
    const get = (item, fld) =>
      item[fld] ?? item.product?.[fld] ?? item.product?.product?.[fld];

    const normalizedItems = (bill.items || []).map((it) => ({
      _id: it._id,
      product: it.product?._id || it.product || "",

      /* basic fields */
      name: get(it, "name"),
      hsnCode: get(it, "hsnCode"),
      manufacturerName: get(it, "manufacturerName") || get(it, "manufacturer"),
      batchNo: get(it, "batchNo") || get(it, "batchNumber"),
      expiryDate:
        (it.expiryDate || it.product?.expiryDate)?.split("T")?.[0] || "",
      rate: Number(get(it, "rate") ?? get(it, "costPrice") ?? 0),
      retailPrice: Number(get(it, "retailPrice") ?? get(it, "price") ?? 0),
      discountPercent: Number(get(it, "discountPercent") ?? 0),
      scheme: get(it, "scheme") ?? "",
      cgstPercent: Number(get(it, "cgstPercent") ?? 0),
      sgstPercent: Number(get(it, "sgstPercent") ?? 0),
      qnty: Number(get(it, "qnty") ?? 1),
      pack: get(it, "pack") || "1x1",
      amount: Number(get(it, "amount") ?? 0),

      /* ⬇️⬇️⬇️  NEW – unit level  */
      subUnits: Number(
        get(it, "subUnits") ||
          (it.pack?.includes("x") ? Number(it.pack.split("x")[1]) : null) ||
          (it.product?.pack?.includes("x")
            ? Number(it.product.pack.split("x")[1])
            : null) ||
          1
      ),
      pricePerUnit: Number(
        get(it, "pricePerUnit") ||
          (get(it, "retailPrice") &&
          get(it, "subUnits", it.product) &&
          get(it, "subUnits", it.product) !== 0
            ? get(it, "retailPrice") / get(it, "subUnits", it.product)
            : 0)
      ),
    }));

    setEditData({
      ...bill,
      purchasedDate: bill.purchasedDate ? bill.purchasedDate.split("T")[0] : "",
      items: normalizedItems,
    });
    setExpanded((prev) => ({ ...prev, [bill._id]: true }));
  };

  const cancelEdit = () => {
    setEditBillId(null);
    setEditData({});
  };

  const updateField = (field, value) => {
    setEditData((prev) => ({ ...prev, [field]: value }));
  };

  const updateItemField = (index, field, value) => {
    setEditData((prev) => {
      const items = [...(prev.items || [])];
      items[index] = { ...items[index], [field]: value };

      // keep derived fields in sync while typing
      if (field === "retailPrice" || field === "subUnits") {
        const rp = Number(items[index].retailPrice || 0);
        const su = Number(items[index].subUnits || 1);
        items[index].pricePerUnit = su ? Number((rp / su).toFixed(4)) : 0;
      }
      if (field === "qnty" || field === "rate") {
        const q = Number(items[index].qnty || 0);
        const r = Number(items[index].rate || 0);
        items[index].amount = Number((q * r).toFixed(2));
      }

      return { ...prev, items };
    });
  };

  const saveChanges = async () => {
    if (!editData || !editData._id) return;
    try {
      setLoading(true);
      const payload = {
        supplierName: editData.supplierName,
        invoiceNumber: editData.invoiceNumber,
        purchasedDate: editData.purchasedDate
          ? new Date(editData.purchasedDate).toISOString()
          : null,
        paymentStatus: editData.paymentStatus,
        items: (editData.items || []).map((i) => ({
          product: i.product || null,
          name: i.name || "",
          hsnCode: i.hsnCode || "",
          manufacturerName: i.manufacturerName || "",
          batchNo: i.batchNo || "",
          expiryDate: i.expiryDate
            ? new Date(i.expiryDate).toISOString()
            : null,
          rate: Number(i.rate) || 0,
          retailPrice: Number(i.retailPrice) || 0,
          discountPercent: Number(i.discountPercent) || 0,
          packType: i.packType || "",
          scheme: i.scheme || "",
          cgstPercent: Number(i.cgstPercent) || 0,
          sgstPercent: Number(i.sgstPercent) || 0,
          qnty: Number(i.qnty) || 0,
          pack: i.pack || "",
          amount: Number(i.amount) || Number(i.qnty || 0) * Number(i.rate || 0),

          /* ⬇️⬇️⬇️  NEW – forward unit-level data */
          subUnits: Number(i.subUnits) || 1,
          pricePerUnit: Number(i.pricePerUnit) || 0,
        })),
      };

      await axios.put(`${API_BASE}/purchase-bills/${editData._id}`, payload, {
        withCredentials: true,
      });

      alert("✅ Purchase bill updated successfully!");
      cancelEdit();
      fetchBills(page, search);
    } catch (err) {
      console.error("Failed to update purchase bill:", err);
      alert(err?.response?.data?.message || "Update failed");
    } finally {
      setLoading(false);
    }
  };

  const addItemRow = () => {
    setEditData((prev) => ({
      ...prev,
      items: [
        ...(prev.items || []),
        {
          _id: `new-${Date.now()}`,
          product: "",
          name: "",
          hsnCode: "",
          manufacturerName: "",
          batchNo: "",
          expiryDate: "",
          rate: 0,
          retailPrice: 0,
          discountPercent: 0,
          scheme: "",
          cgstPercent: 0,
          sgstPercent: 0,
          qnty: 1,
          pack: "1x1",
          amount: 0,

          /* ⬇️⬇️⬇️  NEW – unit-level fields */
          subUnits: 1,
          pricePerUnit: 0,
        },
      ],
    }));
  };

  const removeItemRow = (index) => {
    setEditData((prev) => {
      const items = [...(prev.items || [])];
      items.splice(index, 1);
      return { ...prev, items };
    });
  };

  /* ---------------- Render ---------------- */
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
              fetchBills(1, search);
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
            </div>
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
                  <th className="p-3 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {bills.length > 0 ? (
                  bills.map((bill) => {
                    const isEditing = editBillId === bill._id;
                    const data = isEditing ? editData : bill;

                    return (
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
                              ? new Date(
                                  bill.purchasedDate
                                ).toLocaleDateString()
                              : "-"}
                          </td>
                          <td className="p-3">
                            {bill.paymentStatus || "PENDING"}
                          </td>
                          <td className="p-3 font-semibold">
                            ₹{Number(bill.totalAmount || 0).toFixed(2)}
                          </td>
                          <td className="p-3 flex gap-2">
                            <button
                              onClick={(e) => handleEdit(bill, e)}
                              className="px-2 py-1 text-sm bg-blue-100 text-blue-600 rounded hover:bg-blue-200 flex items-center gap-1"
                            >
                              <BiEdit /> Edit
                            </button>
                            <button
                              onClick={(e) => openDeleteModal(bill._id, e)}
                              className="px-2 py-1 text-sm bg-red-100 text-red-600 rounded hover:bg-red-200 flex items-center gap-1"
                            >
                              <BiX /> Delete
                            </button>
                          </td>
                        </tr>
                        {expanded[bill._id] && (
                          <>
                            <tr>
                              <td colSpan="7" className="bg-gray-50 p-4">
                                {isEditing ? (
                                  <>
                                    {/* Header inputs */}
                                    <div className="grid grid-cols-4 gap-4 mb-4">
                                      <input
                                        className="border rounded p-2"
                                        value={data.supplierName || ""}
                                        onChange={(e) =>
                                          updateField(
                                            "supplierName",
                                            e.target.value
                                          )
                                        }
                                        placeholder="Supplier Name"
                                      />
                                      <input
                                        className="border rounded p-2"
                                        value={data.invoiceNumber || ""}
                                        onChange={(e) =>
                                          updateField(
                                            "invoiceNumber",
                                            e.target.value
                                          )
                                        }
                                        placeholder="Invoice Number"
                                      />
                                      <input
                                        type="date"
                                        className="border rounded p-2"
                                        value={data.purchasedDate || ""}
                                        onChange={(e) =>
                                          updateField(
                                            "purchasedDate",
                                            e.target.value
                                          )
                                        }
                                      />
                                      <select
                                        className="border rounded p-2"
                                        value={data.paymentStatus || "PENDING"}
                                        onChange={(e) =>
                                          updateField(
                                            "paymentStatus",
                                            e.target.value
                                          )
                                        }
                                      >
                                        <option value="PENDING">PENDING</option>
                                        <option value="PAID">PAID</option>
                                      </select>
                                    </div>

                                    {/* Items editable table */}
                                    <div className="flex justify-end mb-2">
                                      <button
                                        onClick={addItemRow}
                                        className="px-3 py-1 text-sm bg-green-100 text-green-700 rounded hover:bg-green-200 flex items-center gap-1"
                                      >
                                        <BiPlusCircle size={16} /> Add Item
                                      </button>
                                    </div>
                                    <div className="overflow-x-auto rounded-lg border border-brand-100 bg-white shadow-sm">
                                      <table className="min-w-full border-collapse">
                                        <thead className="bg-brand-100 text-gray-700 text-sm">
                                          <tr>
                                            <th className="p-2 text-left">
                                              Product
                                            </th>
                                            <th className="p-2 text-left">
                                              HSN
                                            </th>
                                            <th className="p-2 text-left">
                                              Manufacturer
                                            </th>
                                            <th className="p-2 text-left">
                                              Batch
                                            </th>
                                            <th className="p-2 text-left">
                                              Pack
                                            </th>
                                            <th className="p-2 text-left">
                                              Expiry
                                            </th>
                                            <th className="p-2 text-left">
                                              Qty
                                            </th>
                                            <th className="p-2 text-left">
                                              Rate
                                            </th>
                                            <th className="p-2 text-left">
                                              MRP
                                            </th>
                                            <th className="p-2 text-left">
                                              Disc%
                                            </th>
                                            <th className="p-2 text-left">
                                              Scheme
                                            </th>
                                            <th className="p-2 text-left">
                                              CGST%
                                            </th>
                                            <th className="p-2 text-left">
                                              SGST%
                                            </th>
                                            <th className="p-2 text-left">
                                              Sub-Units
                                            </th>
                                            <th className="p-2 text-left">
                                              Price / Unit
                                            </th>
                                            <th className="p-2 text-left">
                                              Amount
                                            </th>
                                            <th className="p-2 text-center">
                                              Actions
                                            </th>
                                          </tr>
                                        </thead>
                                        <tbody>
                                          {(data.items || []).map((item, i) => (
                                            <tr
                                              key={item._id || `${i}`}
                                              className="border-b text-sm"
                                            >
                                              <td className="p-2 w-40">
                                                <input
                                                  className="border rounded p-1 w-full"
                                                  value={item.name || ""}
                                                  onChange={(e) =>
                                                    updateItemField(
                                                      i,
                                                      "name",
                                                      e.target.value
                                                    )
                                                  }
                                                />
                                              </td>
                                              <td className="p-2 w-24">
                                                <input
                                                  className="border rounded p-1 w-full"
                                                  value={item.hsnCode || ""}
                                                  onChange={(e) =>
                                                    updateItemField(
                                                      i,
                                                      "hsnCode",
                                                      e.target.value
                                                    )
                                                  }
                                                />
                                              </td>
                                              <td className="p-2 w-32">
                                                <input
                                                  className="border rounded p-1 w-full"
                                                  value={
                                                    item.manufacturerName || ""
                                                  }
                                                  onChange={(e) =>
                                                    updateItemField(
                                                      i,
                                                      "manufacturerName",
                                                      e.target.value
                                                    )
                                                  }
                                                />
                                              </td>
                                              <td className="p-2 w-24">
                                                <input
                                                  className="border rounded p-1 w-full"
                                                  value={item.batchNo || ""}
                                                  onChange={(e) =>
                                                    updateItemField(
                                                      i,
                                                      "batchNo",
                                                      e.target.value
                                                    )
                                                  }
                                                />
                                              </td>
                                              <td className="p-2 w-24">
                                                <input
                                                  className="border rounded p-1 w-full"
                                                  value={item.pack || ""}
                                                  onChange={(e) =>
                                                    updateItemField(
                                                      i,
                                                      "pack",
                                                      e.target.value
                                                    )
                                                  }
                                                />
                                              </td>
                                              <td className="p-2 w-36">
                                                <input
                                                  type="date"
                                                  className="border rounded p-1 w-full"
                                                  value={item.expiryDate || ""}
                                                  onChange={(e) =>
                                                    updateItemField(
                                                      i,
                                                      "expiryDate",
                                                      e.target.value
                                                    )
                                                  }
                                                />
                                              </td>
                                              <td className="p-2 w-20">
                                                <input
                                                  type="number"
                                                  className="border rounded p-1 w-full text-center"
                                                  value={item.qnty}
                                                  onChange={(e) =>
                                                    updateItemField(
                                                      i,
                                                      "qnty",
                                                      Number(e.target.value)
                                                    )
                                                  }
                                                />
                                              </td>
                                              <td className="p-2 w-28">
                                                <input
                                                  type="number"
                                                  className="border rounded p-1 w-full text-center"
                                                  value={item.rate}
                                                  onChange={(e) =>
                                                    updateItemField(
                                                      i,
                                                      "rate",
                                                      Number(e.target.value)
                                                    )
                                                  }
                                                />
                                              </td>
                                              <td className="p-2 w-28">
                                                <input
                                                  type="number"
                                                  className="border rounded p-1 w-full text-center"
                                                  value={item.retailPrice}
                                                  onChange={(e) =>
                                                    updateItemField(
                                                      i,
                                                      "retailPrice",
                                                      Number(e.target.value)
                                                    )
                                                  }
                                                />
                                              </td>
                                              <td className="p-2 w-20">
                                                <input
                                                  type="number"
                                                  className="border rounded p-1 w-full text-center"
                                                  value={item.discountPercent}
                                                  onChange={(e) =>
                                                    updateItemField(
                                                      i,
                                                      "discountPercent",
                                                      Number(e.target.value)
                                                    )
                                                  }
                                                />
                                              </td>
                                              <td className="p-2 w-28">
                                                <input
                                                  className="border rounded p-1 w-full text-center"
                                                  value={item.scheme || ""}
                                                  onChange={(e) =>
                                                    updateItemField(
                                                      i,
                                                      "scheme",
                                                      e.target.value
                                                    )
                                                  }
                                                />
                                              </td>
                                              <td className="p-2 w-20">
                                                <input
                                                  type="number"
                                                  className="border rounded p-1 w-full text-center"
                                                  value={item.cgstPercent}
                                                  onChange={(e) =>
                                                    updateItemField(
                                                      i,
                                                      "cgstPercent",
                                                      Number(e.target.value)
                                                    )
                                                  }
                                                />
                                              </td>
                                              <td className="p-2 w-20">
                                                <input
                                                  type="number"
                                                  className="border rounded p-1 w-full text-center"
                                                  value={item.sgstPercent}
                                                  onChange={(e) =>
                                                    updateItemField(
                                                      i,
                                                      "sgstPercent",
                                                      Number(e.target.value)
                                                    )
                                                  }
                                                />
                                              </td>
                                              <td className="p-2 w-20">
                                                <input
                                                  type="number"
                                                  className="border rounded p-1 w-full text-center"
                                                  value={item.subUnits}
                                                  onChange={(e) =>
                                                    updateItemField(
                                                      i,
                                                      "subUnits",
                                                      Number(e.target.value)
                                                    )
                                                  }
                                                />
                                              </td>
                                              <td className="p-2 w-24">
                                                <input
                                                  type="number"
                                                  className="border rounded p-1 w-full text-center"
                                                  value={item.pricePerUnit ?? 0} // ⬅️⬅️⬅️  FIX HERE
                                                  onChange={(e) =>
                                                    updateItemField(
                                                      i,
                                                      "pricePerUnit",
                                                      Number(e.target.value)
                                                    )
                                                  }
                                                />
                                              </td>
                                              <td className="p-2 w-28">
                                                <input
                                                  type="number"
                                                  className="border rounded p-1 w-full text-center"
                                                  value={item.amount}
                                                  onChange={(e) =>
                                                    updateItemField(
                                                      i,
                                                      "amount",
                                                      Number(e.target.value)
                                                    )
                                                  }
                                                />
                                              </td>
                                              <td className="p-2 w-10 text-center">
                                                <button
                                                  onClick={() =>
                                                    removeItemRow(i)
                                                  }
                                                  className="text-red-600 hover:text-red-800"
                                                  title="Remove item"
                                                >
                                                  <BiX size={18} />
                                                </button>
                                              </td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>

                                    {/* actions */}
                                    <div className="flex justify-end gap-3 mt-4">
                                      <button
                                        onClick={cancelEdit}
                                        className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300 flex items-center gap-1"
                                      >
                                        <BiX /> Cancel
                                      </button>
                                      <button
                                        onClick={saveChanges}
                                        className="px-4 py-2 bg-brand-600 text-white rounded hover:bg-brand-700 flex items-center gap-1"
                                      >
                                        <BiSave /> Save Changes
                                      </button>
                                    </div>
                                  </>
                                ) : (
                                  <>
                                    {/* READ-ONLY ITEMS TABLE */}
                                    <div className="overflow-x-auto rounded-lg border border-brand-100 bg-white shadow-sm">
                                      <table className="min-w-full border-collapse">
                                        <thead className="bg-brand-100 text-gray-700 text-sm">
                                          <tr>
                                            <th className="p-2 text-left">
                                              Product
                                            </th>
                                            <th className="p-2 text-left">
                                              HSN
                                            </th>
                                            <th className="p-2 text-left">
                                              Manufacturer
                                            </th>
                                            <th className="p-2 text-left">
                                              Batch
                                            </th>
                                            <th className="p-2 text-left">
                                              Pack
                                            </th>
                                            <th className="p-2 text-left">
                                              Expiry
                                            </th>
                                            <th className="p-2 text-left">
                                              Qty
                                            </th>
                                            <th className="p-2 text-left">
                                              Rate
                                            </th>
                                            <th className="p-2 text-left">
                                              MRP
                                            </th>
                                            <th className="p-2 text-left">
                                              Disc%
                                            </th>
                                            <th className="p-2 text-left">
                                              Scheme
                                            </th>
                                            <th className="p-2 text-left">
                                              GST %
                                            </th>
                                            <th className="p-2 text-left">
                                              Units
                                            </th>
                                            <th className="p-2 text-left">
                                              MRP / Unit
                                            </th>
                                            <th className="p-2 text-left">
                                              Amount
                                            </th>
                                          </tr>
                                        </thead>
                                        <tbody>
                                          {bill.items?.map((item) => (
                                            <tr
                                              key={item._id || item.name}
                                              className="border-b text-sm hover:bg-gray-50"
                                            >
                                              <td className="p-2">
                                                {item.name}
                                              </td>
                                              <td className="p-2">
                                                {item.hsnCode}
                                              </td>
                                              <td className="p-2">
                                                {item.manufacturerName}
                                              </td>
                                              <td className="p-2">
                                                {item.batchNo}
                                              </td>
                                              <td className="p-2">
                                                {item?.product?.pack ?? "-"}
                                              </td>
                                              <td className="p-2">
                                                {item.expiryDate
                                                  ? new Date(
                                                      item.expiryDate
                                                    ).toLocaleDateString()
                                                  : "-"}
                                              </td>
                                              <td className="p-2">
                                                {item?.unitsPerPack
                                                  ? item?.unitsPerPack
                                                  : ""}{" "}
                                                {item?.packType
                                                  ? item?.packType
                                                  : ""}
                                              </td>
                                              <td className="p-2">
                                                <td className="p-2">
                                                  ₹
                                                  {item?.product?.costPrice ??
                                                    0}
                                                </td>
                                              </td>
                                              <td className="p-2">
                                                ₹{item.retailPrice}
                                              </td>
                                              <td className="p-2">
                                                {item.discountPercent}%
                                              </td>
                                              <td className="p-2">
                                                {item.scheme}
                                              </td>
                                              <td className="p-2">
                                                {(item.cgstPercent || 0) +
                                                  (item.sgstPercent || 0)}
                                                %
                                              </td>
                                              <td className="p-2">
                                                {item.totalUnits ?? "-"}
                                              </td>
                                              <td className="p-2">
                                                ₹
                                                {item?.product?.pricePerUnit ??
                                                  0}
                                              </td>
                                              <td className="p-2 font-medium">
                                                ₹{item.amount}
                                              </td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  </>
                                )}
                              </td>
                            </tr>

                            {/* separation gap */}
                            <tr>
                              <td colSpan="7">
                                <div className="h-4 bg-transparent" />
                              </td>
                            </tr>
                          </>
                        )}

                        {deleteModal.open && (
                          <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-xs bg-opacity-40">
                            <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-sm">
                              <h3 className="text-lg font-semibold text-gray-800 mb-2">
                                Confirm Delete
                              </h3>
                              <p className="text-gray-600 mb-6">
                                Are you sure you want to delete this purchase
                                bill? This action cannot be undone.
                              </p>
                              <div className="flex justify-end gap-3">
                                <button
                                  onClick={closeDeleteModal}
                                  className="px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300"
                                >
                                  Cancel
                                </button>
                                <button
                                  onClick={confirmDelete}
                                  className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                                >
                                  Yes, Delete
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </Fragment>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="7" className="p-6 text-center text-gray-500">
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
