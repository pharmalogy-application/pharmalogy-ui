// src/pages/Purchases/AddPurchase.jsx
import React, { useEffect, useRef, useState } from "react";
import axios from "../../api/axiosInstance";
import {
  BiSearch,
  BiArrowFromRight,
  BiPlusCircle,
  BiCopy,
  BiLoaderAlt,
  BiX,
} from "react-icons/bi";
import { useNavigate } from "react-router-dom";
import { ping } from "../../components";

const API_BASE = "/api";
const PAGE_SIZE = 12;
const PACK_TYPE_OPTIONS = ["Strip", "Bottle", "Tube", "Box", "Packet", "Unit"];

export default function AddPurchasePage() {
  const navigate = useNavigate();

  const DRAFT_KEY = "purchase_draft";
  const restoredRef = useRef(false);
  const confirmShownRef = useRef(false);

  /* ---------------- bill metadata ---------------- */
  const [bill, setBill] = useState({
    supplierName: "",
    invoiceNumber: "",
    purchasedDate: "",
    paymentStatus: "PENDING",
  });

  const [saving, setSaving] = useState(false);

  /* ---------------- product list rows ---------------- */
  const [products, setProducts] = useState([]);

  /* ---------------- product search / dropdown ---------------- */
  const [productSearch, setProductSearch] = useState("");
  const [productResults, setProductResults] = useState([]);
  const [productDropdownOpen, setProductDropdownOpen] = useState(false);
  const [loadingProduct, setLoadingProduct] = useState(false);
  const productRef = useRef(null);
  const cancelSource = useRef(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const observerRef = useRef(null);

  // Autofill flags
  const [autoDiscount, setAutoDiscount] = useState(false);
  const [autoCGST, setAutoCGST] = useState(false);
  const [autoSGST, setAutoSGST] = useState(false);

  useEffect(() => {
    const handleClick = (e) => {
      if (productRef.current && !productRef.current.contains(e.target)) {
        setProductDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  useEffect(() => {
    if (productSearch.trim().length < 2) {
      setProductResults([]);
      setPage(1);
      setHasMore(true);
      return;
    }

    const t = setTimeout(() => {
      setPage(1);
      setHasMore(true);
      setProductResults([]);
      fetchProducts(1, true);
    }, 300);

    return () => clearTimeout(t);
  }, [productSearch]);

  const handleNumberInput = (index, field, rawValue) => {
    // Allow empty string
    const value = rawValue === "" ? "" : Number(rawValue);

    updateProductField(index, field, value);
  };

  const fetchProducts = async (pageToFetch = 1, fresh = false) => {
    if (loadingProduct) return;
    if (!hasMore && !fresh) return;

    try {
      setLoadingProduct(true);

      //  create abort controller for cancellation
      if (cancelSource.current) cancelSource.current.abort();
      cancelSource.current = new AbortController();

      const [stockRes, masterRes] = await Promise.all([
        axios.get(`${API_BASE}/products`, {
          params: { name: productSearch, page: pageToFetch, limit: PAGE_SIZE },
          signal: cancelSource.current.signal,
        }),
        axios.get(`${API_BASE}/products/masterProducts`, {
          params: { name: productSearch, page: pageToFetch, limit: PAGE_SIZE },
          signal: cancelSource.current.signal,
        }),
      ]);

      const stock = stockRes.data?.data || [];
      const master = masterRes.data?.data || [];

      const combined = [
        ...stock.map((p) => ({ ...p, type: "stock" })),
        ...master.map((p) => ({ ...p, type: "master" })),
      ];

      setProductResults((prev) => (fresh ? combined : [...prev, ...combined]));
      setHasMore(combined.length >= PAGE_SIZE);
      setProductDropdownOpen(true);
    } catch (err) {
      if (err.name !== "AbortError") {
        console.error("Product search failed:", err);
      }
    } finally {
      setLoadingProduct(false);
    }
  };

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first.isIntersecting && hasMore && !loadingProduct) {
          setPage((p) => p + 1);
        }
      },
      { threshold: 1 }
    );
    const current = observerRef.current;
    if (current) observer.observe(current);
    return () => observer.disconnect();
  }, [hasMore, loadingProduct]);

  useEffect(() => {
    if (page > 1) fetchProducts(page);
  }, [page]); // eslint-disable-line

  //drafting useEffects

  // Restore draft on mount
  useEffect(() => {
    if (confirmShownRef.current) return;
    confirmShownRef.current = true;

    const draft = localStorage.getItem(DRAFT_KEY);
    if (!draft) return;

    const parsed = JSON.parse(draft);

    const shouldRestore = window.confirm(
      "You have an unsaved purchase in progress. Restore it?"
    );

    if (shouldRestore) {
      restoredRef.current = true;
      setBill(parsed.bill || {});
      setProducts(parsed.products || []);
    } else {
      localStorage.removeItem(DRAFT_KEY);
    }
  }, []);

  useEffect(() => {
    if (restoredRef.current) {
      restoredRef.current = false;
      return; // skip first save after restore
    }

    if (products.length === 0 && !bill.supplierName) return;

    const draft = { bill, products };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  }, [bill, products]);

  useEffect(() => {
    return () => {
      const draft = localStorage.getItem(DRAFT_KEY);
      if (draft) ping.success("Your progress was saved locally ✅");
    };
  }, []);

  /* ---------------- product row helpers ---------------- */

  const addBlankRow = () => {
    setProducts((prev) => [
      ...prev,
      {
        name: "",
        hsnCode: "",
        manufacturerName: "",
        batchNo: "",
        packType: "Strip",
        qnty: 1, // packsQuantity (sent)
        unitsPerPack: 1, // UI-only (not sent)
        pack: "1x1", // auto
        rate: 0, // cost per pack
        retailPrice: 0, // MRP per pack
        discountPercent: 0,
        scheme: "",
        cgstPercent: 0,
        sgstPercent: 0,
        expiryDate: "",
        amount: 0, // qnty * rate
      },
    ]);
  };

  const copyAndAddRow = () => {
    if (products.length === 0) return addBlankRow();
    const last = products[products.length - 1];
    setProducts((prev) => [
      ...prev,
      { ...last, batchNo: "", expiryDate: "", amount: 0 },
    ]);
  };

  const addProductFromSearch = (p) => {
    const isStock = p.type === "stock";
    // derive unitsPerPack from product pack or subUnits
    const unitsPerPack =
      Number(p.subUnits) ||
      Number(p.unitsPerPack) ||
      Number((p.pack && String(p.pack).split("x")[1]) || 1);

    // packs purchased default: packsQuantity or 1
    const packsQuantity = isStock ? Number(p.stockPacks ?? p.stock ?? 1) : 1; // master items default 1

    // rate (cost per pack) prefer costPrice then rate
    const rate = Number(p.costPrice ?? p.rate ?? 0);

    // retailPrice (MRP per pack) prefer price field
    const retailPrice = Number(p.price ?? p.retailPrice ?? 0);

    // amount = qnty * rate (cost total)
    const amount = Number((packsQuantity * rate).toFixed(2));

    const newRow = {
      name: p.name || "",
      hsnCode: p.hsnCode || "",
      manufacturerName: p.manufacturer || "",
      batchNo: p.batchNumber || "",
      packType: p.packType || "Strip",
      qnty: packsQuantity,
      unitsPerPack: Number(unitsPerPack), // UI-only
      pack: `1x${unitsPerPack}`,
      rate,
      retailPrice,
      discountPercent: Number(p.discountPercentage || 0),
      scheme: p.scheme || "",
      cgstPercent: Number(p.cgstPercent || 0),
      sgstPercent: Number(p.sgstPercent || 0),
      expiryDate: p.expiryDate ? p.expiryDate.split("T")[0] : "",
      amount,
    };

    setProducts((prev) => [...prev, newRow]);
    setProductSearch("");
    setProductDropdownOpen(false);
  };

  const handleNewCustomRow = () => {
    setProducts((prev) => [
      ...prev,
      {
        name: "",
        hsnCode: "",
        manufacturerName: "",
        batchNo: "",
        packType: "Strip",
        qnty: 1,
        unitsPerPack: 1,
        pack: "1x1",
        rate: 0,
        retailPrice: 0,
        discountPercent: 0,
        scheme: "",
        cgstPercent: 0,
        sgstPercent: 0,
        expiryDate: "",
        amount: 0,
      },
    ]);
    setProductDropdownOpen(false);
    setProductSearch("");
  };

  /**
   * updateProductField:
   * - index: row index
   * - field: field name being updated
   * - value: raw value (caller passes parsed numbers for numeric fields)
   *
   * Behavior:
   * - pack is auto-generated from unitsPerPack (UI-only)
   * - amount = qnty * rate
   * - pricePerUnit display = retailPrice / unitsPerPack (NOT sent)
   */
  const updateProductField = (index, field, value) => {
    setProducts((prev) => {
      let updatedRows = prev.map((p, i) => {
        if (i !== index) return p;
        const updated = { ...p, [field]: value };

        const safe = (v) => (v === "" ? "" : Number(v));

        updated.qnty = safe(updated.qnty);
        updated.unitsPerPack = safe(updated.unitsPerPack);
        updated.rate = safe(updated.rate);
        updated.retailPrice = safe(updated.retailPrice);
        updated.discountPercent = safe(updated.discountPercent);
        updated.cgstPercent = safe(updated.cgstPercent);
        updated.sgstPercent = safe(updated.sgstPercent);

        if (updated.unitsPerPack !== "") {
          updated.pack = `1x${updated.unitsPerPack}`;
        }

        if (updated.qnty !== "" && updated.rate !== "") {
          updated.amount = Number((updated.qnty * updated.rate).toFixed(2));
        } else {
          updated.amount = "";
        }

        return updated;
      });

      // ------------------------------
      // AUTO-FILL SYNC LOGIC
      // ------------------------------

      // if user edited row 0 → sync to all rows
      if (index === 0) {
        if (autoDiscount && field === "discountPercent") {
          updatedRows = updatedRows.map((r, idx) =>
            idx === 0
              ? r
              : { ...r, discountPercent: updatedRows[0].discountPercent }
          );
        }
        if (autoCGST && field === "cgstPercent") {
          updatedRows = updatedRows.map((r, idx) =>
            idx === 0 ? r : { ...r, cgstPercent: updatedRows[0].cgstPercent }
          );
        }
        if (autoSGST && field === "sgstPercent") {
          updatedRows = updatedRows.map((r, idx) =>
            idx === 0 ? r : { ...r, sgstPercent: updatedRows[0].sgstPercent }
          );
        }
      }

      return updatedRows;
    });
  };

  const removeProduct = (index) =>
    setProducts((prev) => prev.filter((_, i) => i !== index));

  /* ---------------- Save Purchase ---------------- */
  const computeTotalAmount = () =>
    products.reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const handleSavePurchase = async () => {
    if (!bill.supplierName?.trim()) {
      return alert("Supplier name is required");
    }
    if (!products.length) return alert("Add at least one product");

    // validation
    for (let i = 0; i < products.length; i++) {
      const r = products[i];
      if (!r.name || !String(r.name).trim())
        return alert(`Product name required in row ${i + 1}`);
      if (Number(r.qnty) <= 0)
        return alert(`Invalid pack quantity in row ${i + 1}`);
      if (Number(r.unitsPerPack) <= 0)
        return alert(`Invalid units per pack in row ${i + 1}`);
      if (Number(r.rate) < 0) return alert(`Invalid rate in row ${i + 1}`);
    }

    // Prepare payload exactly as backend expects (Option A):
    // - send pack: "1x{unitsPerPack}" and qnty (packs)
    // - do NOT send unitsPerPack/subUnits or pricePerUnit
    const payload = {
      supplierName: bill.supplierName,
      invoiceNumber: bill.invoiceNumber,
      purchasedDate: bill.purchasedDate || undefined,
      paymentStatus: bill.paymentStatus || "PENDING",
      items: products.map((p) => ({
        name: p.name,
        hsnCode: p.hsnCode,
        manufacturerName: p.manufacturerName,
        batchNo: p.batchNo,
        expiryDate: p.expiryDate || "",
        rate: Number(p.rate || 0),
        retailPrice: Number(p.retailPrice || 0),
        discountPercent: Number(p.discountPercent || 0),
        scheme: p.scheme || "",
        cgstPercent: Number(p.cgstPercent || 0),
        sgstPercent: Number(p.sgstPercent || 0),

        // canonical pack/unit fields (only pack + qnty)
        packType: p.packType || "Strip",
        qnty: Number(p.qnty || 0),
        pack: p.pack || `1x${Number(p.unitsPerPack || 1)}`,

        // amount optional (controller will fallback to qnty * rate)
        amount: Number(p.amount || Number((p.qnty || 0) * (p.rate || 0))),
      })),
      totalAmount: computeTotalAmount(),
    };

    try {
      setSaving(true);
      await axios.post(`${API_BASE}/purchase-bills/add`, payload, {
        withCredentials: true,
      });

      alert("✅ Purchase added successfully!");
      localStorage.removeItem(DRAFT_KEY);
      navigate("/purchases/all");
    } catch (err) {
      console.error("Failed to save purchase:", err);
      alert(err?.response?.data?.message || "Failed to add purchase");
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- UI ---------------- */
  return (
    <div className="w-full mx-auto">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold text-brand-700">Add Purchase</h1>
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("/purchases/all")}
            className="flex items-center gap-2 px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
          >
            <BiArrowFromRight /> View All Purchases
          </button>
          <button
            onClick={addBlankRow}
            className="flex items-center gap-2 px-3 py-2 bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
          >
            <BiPlusCircle /> Add Row
          </button>
          <button
            onClick={copyAndAddRow}
            className="flex items-center gap-2 px-3 py-2 bg-green-100 text-green-700 rounded hover:bg-green-200"
          >
            <BiCopy /> Copy Row
          </button>
        </div>
      </div>

      {/* Supplier Info */}
      <div className="grid md:grid-cols-2 gap-3 mb-6">
        <input
          className="border rounded p-2"
          placeholder="Supplier Name"
          value={bill.supplierName}
          onChange={(e) =>
            setBill((prev) => ({ ...prev, supplierName: e.target.value }))
          }
        />
        <input
          className="border rounded p-2"
          placeholder="Invoice Number"
          value={bill.invoiceNumber}
          onChange={(e) =>
            setBill((prev) => ({ ...prev, invoiceNumber: e.target.value }))
          }
        />
        <input
          type="date"
          className="border rounded p-2"
          value={bill.purchasedDate}
          onChange={(e) =>
            setBill((prev) => ({ ...prev, purchasedDate: e.target.value }))
          }
        />
        <select
          className="border rounded p-2"
          value={bill.paymentStatus}
          onChange={(e) =>
            setBill((prev) => ({ ...prev, paymentStatus: e.target.value }))
          }
        >
          <option value="PENDING">PENDING</option>
          <option value="PAID">PAID</option>
        </select>
      </div>

      {/* Product Search */}
      <div className="mb-3 relative" ref={productRef}>
        <label className="block text-lg font-medium mb-2">
          Add Products (search or add custom)
        </label>
        <div className="flex items-center border rounded p-2">
          <BiSearch className="text-gray-500 mr-2" />
          <input
            type="text"
            placeholder="Search product..."
            className="flex-1 outline-none"
            value={productSearch}
            onChange={(e) => setProductSearch(e.target.value)}
            onFocus={() => {
              if (productSearch.trim().length >= 2)
                setProductDropdownOpen(true);
            }}
          />
          <button
            onClick={handleNewCustomRow}
            className="ml-2 text-green-700"
            title="Add custom product"
          >
            <BiPlusCircle />
          </button>
        </div>

        {productDropdownOpen && (
          <div className="absolute w-full mt-1 bg-white border rounded shadow-lg max-h-64 overflow-y-auto z-20">
            {productResults.length === 0 && !loadingProduct ? (
              <div className="p-3 text-center text-gray-500 text-sm">
                {productSearch.trim().length < 2
                  ? "Type at least 2 characters to search."
                  : "No products found."}
              </div>
            ) : (
              <>
                {productResults.map((p, idx) => (
                  <div
                    key={`${p._id}-${idx}`}
                    className="p-2 hover:bg-gray-100 cursor-pointer text-sm flex justify-between"
                    onClick={() => addProductFromSearch(p)}
                  >
                    <div>
                      <div className="font-medium">{p.name}</div>

                      {p.type === "stock" ? (
                        <div className="text-xs text-gray-500">
                          {`${
                            p.pack ||
                            (p.unitsPerPack ? `1 x ${p.unitsPerPack}` : "")
                          } | Batch: ${p.batchNumber || "N/A"} | MRP: ₹${
                            p.price || "N/A"
                          }`}
                        </div>
                      ) : (
                        <div className="text-xs text-gray-500">
                          {`${p.short_composition1 || ""} ${
                            p.short_composition2 || ""
                          } | ${p.pack_size_label || ""}`}
                        </div>
                      )}
                    </div>

                    {p.type === "stock" ? (
                      <div className="text-green-600 text-xs">
                        In Stock (
                        {p.remainingUnits ?? p.stockUnits ?? p.stock ?? 0}{" "}
                        units)
                      </div>
                    ) : (
                      <div className="text-red-500 text-xs">Not in stock</div>
                    )}
                  </div>
                ))}

                {loadingProduct && (
                  <div className="p-3 text-center text-gray-400 text-sm">
                    <BiLoaderAlt className="inline animate-spin mr-1" />
                    Loading...
                  </div>
                )}

                <div ref={observerRef} className="h-3" />
              </>
            )}

            <div
              className="sticky bottom-0 bg-gray-50 border-t text-blue-600 hover:bg-blue-50 cursor-pointer text-sm text-center py-2"
              onClick={() => {
                handleNewCustomRow();
                setProductDropdownOpen(false);
              }}
            >
              + Add custom product
            </div>
          </div>
        )}
      </div>

      {/* Products Table */}
      {products.length > 0 && (
        <div
          className="mb-6 overflow-x-auto border rounded-lg"
          style={{ maxHeight: "420px", overflowY: "auto" }}
        >
          <table className="w-full text-sm border-collapse">
            <thead className="bg-gray-100 whitespace-nowrap sticky top-0 z-10">
              <tr>
                <th className="p-2 text-left">Product</th>
                <th className="p-2 text-left">HSN</th>
                <th className="p-2 text-left">Mfr.</th>
                <th className="p-2 text-left">Batch</th>
                <th className="p-2 text-left">Pack</th>
                <th className="p-2 text-left">Packs</th>
                <th className="p-2 text-left">Units/Pack</th>
                <th className="p-2 text-left">Units</th>
                <th className="p-2 text-left">Rate/Pack</th>
                <th className="p-2 text-left">MRP</th>
                <th className="p-2 text-left">Unit ₹</th>
                <th className="p-2 text-left">
                  Disc%
                  <input
                    type="checkbox"
                    className="ml-2"
                    checked={autoDiscount}
                    onChange={(e) => {
                      setAutoDiscount(e.target.checked);

                      // when enabling, immediately copy row0 → all
                      if (e.target.checked && products.length > 0) {
                        const first = products[0].discountPercent;
                        setProducts((prev) =>
                          prev.map((r, idx) =>
                            idx === 0 ? r : { ...r, discountPercent: first }
                          )
                        );
                      }
                    }}
                  />
                </th>
                <th className="p-2 text-left">
                  CGST%
                  <input
                    type="checkbox"
                    className="ml-2"
                    checked={autoCGST}
                    onChange={(e) => {
                      setAutoCGST(e.target.checked);
                      if (e.target.checked && products.length > 0) {
                        const first = products[0].cgstPercent;
                        setProducts((prev) =>
                          prev.map((r, idx) =>
                            idx === 0 ? r : { ...r, cgstPercent: first }
                          )
                        );
                      }
                    }}
                  />
                </th>
                <th className="p-2 text-left">
                  SGST%
                  <input
                    type="checkbox"
                    className="ml-2"
                    checked={autoSGST}
                    onChange={(e) => {
                      setAutoSGST(e.target.checked);
                      if (e.target.checked && products.length > 0) {
                        const first = products[0].sgstPercent;
                        setProducts((prev) =>
                          prev.map((r, idx) =>
                            idx === 0 ? r : { ...r, sgstPercent: first }
                          )
                        );
                      }
                    }}
                  />
                </th>
                <th className="p-2 text-left">Expiry</th>
                <th className="p-2 text-right">Amount</th>
                <th className="p-2 text-center">X</th>
              </tr>
            </thead>

            <tbody>
              {products.map((p, i) => {
                const unitsPerPack = Number(p.unitsPerPack || 1);
                const totalUnits = Number(p.qnty || 0) * unitsPerPack;
                const pricePerUnitDisplay =
                  unitsPerPack > 0
                    ? Number(
                        (Number(p.retailPrice || 0) / unitsPerPack).toFixed(4)
                      )
                    : 0;
                return (
                  <tr key={i} className="border-t">
                    <td
                      className="p-2"
                      style={{
                        width: "auto",
                        minWidth: "200px",
                        whiteSpace: "nowrap",
                      }}
                    >
                      <input
                        className="border rounded p-1 w-full"
                        style={{ width: "100%" }}
                        value={p.name}
                        onChange={(e) =>
                          updateProductField(i, "name", e.target.value)
                        }
                      />
                    </td>

                    <td className="p-2 w-20">
                      <input
                        className="border rounded p-1 w-full"
                        value={p.hsnCode || ""}
                        onChange={(e) =>
                          updateProductField(i, "hsnCode", e.target.value)
                        }
                      />
                    </td>

                    <td className="p-2 w-36">
                      <input
                        className="border rounded p-1 w-full"
                        value={p.manufacturerName || ""}
                        onChange={(e) =>
                          updateProductField(
                            i,
                            "manufacturerName",
                            e.target.value
                          )
                        }
                      />
                    </td>

                    <td className="p-2 w-28">
                      <input
                        className="border rounded p-1 w-full"
                        value={p.batchNo || ""}
                        onChange={(e) =>
                          updateProductField(i, "batchNo", e.target.value)
                        }
                      />
                    </td>

                    <td className="p-2 w-28">
                      <select
                        className="border rounded p-1 w-full"
                        value={p.packType || "Strip"}
                        onChange={(e) =>
                          updateProductField(i, "packType", e.target.value)
                        }
                      >
                        {PACK_TYPE_OPTIONS.map((opt) => (
                          <option value={opt} key={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="p-2 w-24">
                      <input
                        type="number"
                        min="0"
                        className="border rounded p-1 w-full text-center"
                        value={p.qnty === "" ? "" : p.qnty}
                        onChange={(e) =>
                          handleNumberInput(i, "qnty", e.target.value)
                        }
                      />
                    </td>

                    <td className="p-2 w-24">
                      <input
                        type="number"
                        min="1"
                        className="border rounded p-1 w-full text-center"
                        value={p.unitsPerPack === "" ? "" : p.unitsPerPack}
                        onChange={(e) =>
                          handleNumberInput(i, "unitsPerPack", e.target.value)
                        }
                      />
                    </td>

                    <td className="p-2 w-24 text-center">{totalUnits}</td>

                    <td className="p-2 w-28">
                      <input
                        type="number"
                        min="0"
                        className="border rounded p-1 w-full text-center"
                        value={p.rate === "" ? "" : p.rate}
                        onChange={(e) =>
                          handleNumberInput(i, "rate", e.target.value)
                        }
                      />
                    </td>

                    <td className="p-2 w-28">
                      <input
                        type="number"
                        min="0"
                        className="border rounded p-1 w-full text-center"
                        value={p.retailPrice === "" ? "" : p.retailPrice}
                        onChange={(e) =>
                          handleNumberInput(i, "retailPrice", e.target.value)
                        }
                      />
                    </td>

                    {/* Price per unit is display-only and auto-calculated */}
                    <td className="p-2 w-28 text-center">
                      {Number(pricePerUnitDisplay || 0).toFixed(4)}
                    </td>

                    <td className="p-2 w-20">
                      <input
                        type="number"
                        min="0"
                        className="border rounded p-1 w-full text-center"
                        value={
                          p.discountPercent === "" ? "" : p.discountPercent
                        }
                        onChange={(e) =>
                          handleNumberInput(
                            i,
                            "discountPercent",
                            e.target.value
                          )
                        }
                      />
                    </td>

                    <td className="p-2 w-20">
                      <input
                        type="number"
                        min="0"
                        className="border rounded p-1 w-full text-center"
                        value={p.cgstPercent === "" ? "" : p.cgstPercent}
                        onChange={(e) =>
                          handleNumberInput(i, "cgstPercent", e.target.value)
                        }
                      />
                    </td>

                    <td className="p-2 w-20">
                      <input
                        type="number"
                        min="0"
                        className="border rounded p-1 w-full text-center"
                        value={p.cgstPercent === "" ? "" : p.cgstPercent}
                        onChange={(e) =>
                          handleNumberInput(i, "cgstPercent", e.target.value)
                        }
                      />
                    </td>

                    <td className="p-2 w-32">
                      <input
                        type="date"
                        className="border rounded p-1 w-full"
                        value={p.expiryDate || ""}
                        onChange={(e) =>
                          updateProductField(i, "expiryDate", e.target.value)
                        }
                      />
                    </td>

                    <td className="p-2 text-right font-semibold w-28">
                      ₹{Number(p.amount || 0).toFixed(2)}
                    </td>

                    <td className="p-2 text-center w-20">
                      <button
                        onClick={() => removeProduct(i)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <BiX />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="text-right font-semibold p-3 bg-gray-50">
            Total: ₹{computeTotalAmount().toFixed(2)}
          </div>
        </div>
      )}

      {/* Save */}
      <div className="mb-8">
        <button
          onClick={handleSavePurchase}
          disabled={saving}
          className={`w-full py-3 rounded text-white font-medium transition-all duration-150 ${
            saving
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-brand-600 hover:bg-brand-700"
          }`}
        >
          {saving ? (
            <span className="flex items-center justify-center gap-2">
              <BiLoaderAlt className="animate-spin" /> Saving Purchase...
            </span>
          ) : (
            "Save Purchase"
          )}
        </button>
      </div>
    </div>
  );
}
