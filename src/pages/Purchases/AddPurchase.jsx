import { useState, useEffect, useRef } from "react";
import axios from "axios";
import {
  BiSearch,
  BiLoaderAlt,
  BiArrowFromRight,
  BiCopy,
} from "react-icons/bi";
import { useNavigate } from "react-router-dom";

const API_BASE = "/api";
const PAGE_SIZE = 10;

const AddPurchasePage = () => {
  const navigate = useNavigate();

  const [bill, setBill] = useState({
    supplierName: "",
    invoiceNumber: "",
    purchasedDate: new Date().toISOString().split("T")[0],
    paymentStatus: "PENDING",
  });

  const [saving, setSaving] = useState(false);

  /* ---------------- Product Search ---------------- */
  const [productSearch, setProductSearch] = useState("");
  const [productResults, setProductResults] = useState([]);
  const [loadingProduct, setLoadingProduct] = useState(false);
  const [productDropdownOpen, setProductDropdownOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const observerRef = useRef(null);
  const productRef = useRef(null);
  const cancelSource = useRef(null);

  const [products, setProducts] = useState([]);

  /* ---------------- Click Outside Close ---------------- */
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (productRef.current && !productRef.current.contains(e.target))
        setProductDropdownOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  /* ---------------- Product Search (Infinite) ---------------- */
  useEffect(() => {
    if (productSearch.trim().length < 2) {
      setProductResults([]);
      setPage(1);
      setHasMore(true);
      return;
    }

    const delay = setTimeout(() => {
      setPage(1);
      setHasMore(true);
      setProductResults([]);
      fetchProducts(1, true);
    }, 400);

    return () => clearTimeout(delay);
  }, [productSearch]);

  const fetchProducts = async (pageToFetch = 1, isFresh = false) => {
    if (loadingProduct) return;
    if (!hasMore && !isFresh) return;

    try {
      setLoadingProduct(true);
      if (cancelSource.current) cancelSource.current.cancel();
      cancelSource.current = axios.CancelToken.source();

      const { data } = await axios.get(`${API_BASE}/products/masterProducts`, {
        params: { name: productSearch, page: pageToFetch, limit: PAGE_SIZE },
        withCredentials: true,
        cancelToken: cancelSource.current.token,
      });

      const list = data?.data || [];
      setProductResults((prev) => (isFresh ? list : [...prev, ...list]));
      setHasMore(list.length >= PAGE_SIZE);
      setProductDropdownOpen(true);
    } catch (err) {
      if (!axios.isCancel(err)) console.error("Product fetch failed:", err);
    } finally {
      setLoadingProduct(false);
    }
  };

  /* Infinite Scroll Observer */
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first.isIntersecting && hasMore && !loadingProduct) {
          setPage((prev) => prev + 1);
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
  }, [page]);

  /* ---------------- Product Add / Edit ---------------- */
  const handleSelectProduct = (p) => {
    const newItem = {
      name: p.name,
      hsnCode: p.hsnCode || "",
      manufacturerName: p.manufacturerName || "",
      batchNo: "",
      pack: p.pack || p.packSize || "",
      qnty: 1,
      rate: Number(p.price) || 0,
      retailPrice: Number(p.retailPrice) || Number(p.price) || 0,
      discountPercent: 0,
      scheme: "",
      cgstPercent: 2.5,
      sgstPercent: 2.5,
      expiryDate: "",
      amount: Number(p.price) || 0,
    };
    setProducts((prev) => [...prev, newItem]);
    setProductDropdownOpen(false);
    setProductSearch("");
  };

  const handleAddCustomProduct = () => {
    setProducts((prev) => [
      ...prev,
      {
        name: "",
        hsnCode: "",
        manufacturerName: "",
        batchNo: "",
        pack: "",
        qnty: 1,
        rate: 0,
        retailPrice: 0,
        discountPercent: 0,
        scheme: "",
        cgstPercent: 2.5,
        sgstPercent: 2.5,
        expiryDate: "",
        amount: 0,
      },
    ]);
    setProductDropdownOpen(false);
    setProductSearch("");
  };

  const addBlankRow = () => {
    setProducts((prev) => [
      ...prev,
      {
        name: "",
        hsnCode: "",
        manufacturerName: "",
        batchNo: "",
        pack: "",
        qnty: 1,
        rate: 0,
        retailPrice: 0,
        discountPercent: 0,
        scheme: "",
        cgstPercent: 2.5,
        sgstPercent: 2.5,
        expiryDate: "",
        amount: 0,
      },
    ]);
  };

  const copyAndAddRow = () => {
    if (products.length === 0) return addBlankRow();
    const last = products[products.length - 1];
    setProducts((prev) => [...prev, { ...last, batchNo: "", expiryDate: "" }]);
  };

  const updateProductField = (index, field, value) => {
    setProducts((prev) =>
      prev.map((p, i) => {
        if (i === index) {
          const updated = { ...p, [field]: value };
          const amount =
            (Number(updated.qnty) || 0) * (Number(updated.rate) || 0);
          updated.amount = Number(amount.toFixed(2));
          return updated;
        }
        return p;
      })
    );
  };

  const removeProduct = (index) =>
    setProducts((prev) => prev.filter((_, i) => i !== index));

  const totalAmount = products.reduce(
    (sum, p) => sum + (Number(p.amount) || 0),
    0
  );

  /* ---------------- Save Purchase ---------------- */
  const handleSavePurchase = async () => {
    if (!bill.supplierName.trim()) return alert("Enter supplier name");
    if (products.length === 0) return alert("Add at least one product");

    const payload = {
      ...bill,
      items: products,
      totalAmount,
    };

    try {
      setSaving(true);
      await axios.post(`${API_BASE}/purchase-bills/add`, payload, {
        withCredentials: true,
      });
      alert("✅ Purchase added successfully!");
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
        <button
          onClick={() => navigate("/purchases/all")}
          className="flex items-center gap-1 px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
        >
          <BiArrowFromRight /> View All Purchases
        </button>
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
      <div className="mb-2 relative" ref={productRef}>
        <label className="block text-lg font-medium mb-2">Add Products</label>
        <div className="flex items-center border rounded p-2">
          <BiSearch className="text-gray-500 mr-2" />
          <input
            type="text"
            placeholder="Search product..."
            className="flex-1 outline-none"
            value={productSearch}
            onChange={(e) => setProductSearch(e.target.value)}
            onFocus={() => setProductDropdownOpen(true)}
          />
        </div>

        {productDropdownOpen && (
          <div className="absolute w-full mt-1 bg-white border rounded shadow-lg max-h-64 overflow-y-auto z-20">
            {productResults.length === 0 && !loadingProduct ? (
              <div className="p-3 text-center text-gray-500 text-sm">
                {productSearch.length < 2
                  ? "Start typing to search..."
                  : "No products found"}
              </div>
            ) : (
              <>
                {productResults.map((p, idx) => (
                  <div
                    key={`${p._id}-${idx}`}
                    className="p-2 hover:bg-gray-100 cursor-pointer text-sm flex justify-between"
                    onClick={() => handleSelectProduct(p)}
                  >
                    <span>{p.name}</span>
                    <span className="text-gray-500 text-xs">
                      {p.manufacturerName || ""}
                    </span>
                  </div>
                ))}
                {loadingProduct && (
                  <div className="p-3 text-center text-gray-400 text-sm">
                    <BiLoaderAlt className="inline animate-spin mr-1" />
                    Loading more...
                  </div>
                )}
                <div ref={observerRef} className="h-4" />
              </>
            )}
            <div
              className="sticky bottom-0 bg-gray-50 border-t text-blue-600 hover:bg-blue-50 cursor-pointer text-sm text-center py-2"
              onClick={handleAddCustomProduct}
            >
              + Add Custom Product
            </div>
          </div>
        )}
      </div>

      {/* Product Table */}
      {products.length > 0 && (
        <div className="overflow-x-auto mb-6 border rounded-lg">
          <table className="w-full text-sm border-collapse">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-2 text-left">Product</th>
                <th className="p-2 text-left">HSN</th>
                <th className="p-2 text-left">Manufacturer</th>
                <th className="p-2 text-left">Batch</th>
                <th className="p-2 text-left">Pack</th>
                <th className="p-2 text-left">Qty</th>
                <th className="p-2 text-left">Rate</th>
                <th className="p-2 text-left">MRP</th>
                <th className="p-2 text-left">Discount %</th>
                <th className="p-2 text-left">Scheme</th>
                <th className="p-2 text-left">CGST %</th>
                <th className="p-2 text-left">SGST %</th>
                <th className="p-2 text-left">Expiry</th>
                <th className="p-2 text-right">Amount</th>
                <th className="p-2 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p, i) => (
                <tr key={i} className="border-t">
                  {[
                    "name",
                    "hsnCode",
                    "manufacturerName",
                    "batchNo",
                    "pack",
                  ].map((f) => (
                    <td key={f} className="p-2">
                      <input
                        className="border rounded p-1 w-full"
                        value={p[f]}
                        onChange={(e) =>
                          updateProductField(i, f, e.target.value)
                        }
                      />
                    </td>
                  ))}
                  {[
                    ["qnty", "number"],
                    ["rate", "number"],
                    ["retailPrice", "number"],
                    ["discountPercent", "number"],
                    ["scheme", "text"],
                    ["cgstPercent", "number"],
                    ["sgstPercent", "number"],
                  ].map(([f, type]) => (
                    <td key={f} className="p-2 w-24">
                      <input
                        type={type}
                        className="border rounded p-1 w-full text-center"
                        value={p[f]}
                        onChange={(e) =>
                          updateProductField(i, f, e.target.value)
                        }
                      />
                    </td>
                  ))}
                  <td className="p-2">
                    <input
                      type="date"
                      className="border rounded p-1 w-full"
                      value={p.expiryDate}
                      onChange={(e) =>
                        updateProductField(i, "expiryDate", e.target.value)
                      }
                    />
                  </td>
                  <td className="p-2 text-right font-semibold">
                    ₹{p.amount.toFixed(2)}
                  </td>
                  <td className="p-2 text-center">
                    <button
                      onClick={() => removeProduct(i)}
                      className="text-red-600 hover:text-red-800 text-sm"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="text-right font-semibold p-3 bg-gray-50">
            Total: ₹{totalAmount.toFixed(2)}
          </div>
        </div>
      )}

      {/* Quick Add Buttons - Below Table */}
      {products.length > 0 && (
        <div className="flex gap-3 mb-6">
          <button
            onClick={addBlankRow}
            className="px-3 py-1.5 text-sm rounded bg-blue-100 text-blue-700 hover:bg-blue-200"
          >
            + Add Blank Row
          </button>
          <button
            onClick={copyAndAddRow}
            className="flex items-center gap-1 px-3 py-1.5 text-sm rounded bg-green-100 text-green-700 hover:bg-green-200"
          >
            <BiCopy size={14} /> Copy & Add Row
          </button>
        </div>
      )}

      {/* Save */}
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
  );
};

export default AddPurchasePage;
