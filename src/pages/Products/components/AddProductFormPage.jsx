import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "../../../api/axiosInstance";
import { BiSearch, BiLoaderAlt, BiArrowFromRight } from "react-icons/bi";

const API_BASE = "/api";
const PAGE_SIZE = 10;

export default function AddProductPage() {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [saving, setSaving] = useState(false);

  /* ---------- Master Product Search ---------- */
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [open, setOpen] = useState(true);
  const dropdownRef = useRef(null);
  const observerRef = useRef(null);

  // fetch master products
  const fetchProducts = async (pageToFetch = 1, isFresh = false) => {
    if (loadingSearch) return;
    try {
      setLoadingSearch(true);
      const { data } = await axios.get(`${API_BASE}/products/masterProducts`, {
        params: { name: query, page: pageToFetch, limit: PAGE_SIZE },
        withCredentials: true,
      });
      const list = data.data || [];
      setResults((prev) => (isFresh ? list : [...prev, ...list]));
      setHasMore(list.length >= PAGE_SIZE);
      setOpen(true);
    } catch (err) {
      console.error("Product search failed:", err);
    } finally {
      setLoadingSearch(false);
    }
  };

  // debounce search
  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      setOpen(false);
      return;
    }
    const delay = setTimeout(() => fetchProducts(1, true), 400);
    return () => clearTimeout(delay);
  }, [query]);

  // infinite scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingSearch) {
          setPage((prev) => prev + 1);
        }
      },
      { threshold: 1 }
    );
    const current = observerRef.current;
    if (current) observer.observe(current);
    return () => observer.disconnect();
  }, [hasMore, loadingSearch]);

  useEffect(() => {
    if (page > 1) fetchProducts(page);
  }, [page]);

  // click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  /* ---------- Add product row ---------- */
  const handleSelectMaster = (p) => {
    const newProduct = {
      name: p.name || "",
      brand: p.manufacturer_name || "",
      manufacturer: p.manufacturer_name || "",
      category: "Medicine",
      subcategory: "Allopathic",
      salt: "",
      description:
        (p.short_composition1 || "") +
        (p.short_composition2 ? " " + p.short_composition2 : ""),
      price: p["price(₹)"] || 0,
      costPrice: 0,
      discountPercentage: 0,
      gstPercentage: 0,
      batchNumber: "",
      unit: p.pack_size_label || "unit",
      stock: 0,
      prescriptionRequired: false,
      expiryDate: "",
      cutSelling: false,
      subUnits: "",
      pricePerUnit: "",
      masterProductId: p._id,
    };
    setProducts((prev) => [...prev, newProduct]);
    setQuery("");
    setOpen(false);
  };

  const handleAddCustomProduct = () => {
    setProducts((prev) => [
      ...prev,
      {
        name: "",
        brand: "",
        manufacturer: "",
        category: "Medicine",
        subcategory: "Allopathic",
        salt: "",
        description: "",
        price: "",
        costPrice: "",
        discountPercentage: 0,
        gstPercentage: 0,
        batchNumber: "",
        unit: "unit",
        stock: "",
        prescriptionRequired: false,
        expiryDate: "",
        cutSelling: false,
        subUnits: "",
        pricePerUnit: "",
      },
    ]);
  };

  const updateProductField = (index, field, value) => {
    setProducts((prev) =>
      prev.map((p, i) => (i === index ? { ...p, [field]: value } : p))
    );
  };

  const removeProduct = (index) =>
    setProducts((prev) => prev.filter((_, i) => i !== index));

  /* ---------- Submit multiple products ---------- */
  const handleSave = async () => {
    if (products.length === 0)
      return alert("Please add at least one product before saving.");
    try {
      setSaving(true);
      const payload = { products };
      await axios.post(`${API_BASE}/products/add`, payload, {
        withCredentials: true,
      });
      alert("✅ Products added successfully!");
      navigate("/inventory/all");
    } catch (err) {
      console.error("Failed to add products:", err);
      alert(err?.response?.data?.message || "Failed to add products");
    } finally {
      setSaving(false);
    }
  };

  /* ---------- UI ---------- */
  return (
    <div className="w-full mx-auto">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold text-brand-700">
          Add Multiple Products
        </h1>
        <button
          onClick={() => navigate("/inventory/all")}
          className="flex items-center gap-1 px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
        >
          <BiArrowFromRight /> View All Products
        </button>
      </div>

      {/* Master Search */}
      <div className="mb-8 relative" ref={dropdownRef}>
        <label className="block text-lg font-medium mb-2">
          Search Master Product
        </label>
        <div className="flex items-center border rounded p-2">
          <BiSearch className="text-gray-500 mr-2" />
          <input
            type="text"
            placeholder="Search master products..."
            className="flex-1 outline-none"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setOpen(true)}
          />
        </div>

        {open && (
          <div className="absolute w-full mt-1 bg-white border rounded shadow-lg max-h-64 overflow-y-auto z-20">
            {results.length === 0 && !loadingSearch ? (
              <div className="p-3 text-center text-gray-500 text-sm">
                {query.length < 2 ? "Start typing to search..." : "No results"}
              </div>
            ) : (
              results.map((p, idx) => (
                <div
                  key={p._id || idx}
                  className="p-2 hover:bg-gray-100 cursor-pointer text-sm flex justify-between"
                  onClick={() => handleSelectMaster(p)}
                >
                  <span>{p.name}</span>
                  <span className="text-gray-500 text-xs">
                    {p.manufacturer_name || ""}
                  </span>
                </div>
              ))
            )}
            {loadingSearch && (
              <div className="p-2 text-center text-gray-400 text-sm">
                <BiLoaderAlt className="inline animate-spin mr-1" />
                Loading...
              </div>
            )}
            <div ref={observerRef} className="h-4" />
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
                <th className="p-2 text-left">Name</th>
                <th className="p-2 text-left">Brand</th>
                <th className="p-2 text-left">Manufacturer</th>
                <th className="p-2 text-left">Category</th>
                <th className="p-2 text-left">Subcategory</th>
                <th className="p-2 text-left">Price</th>
                <th className="p-2 text-left">Cost</th>
                <th className="p-2 text-left">Stock</th>
                <th className="p-2 text-left">GST %</th>
                <th className="p-2 text-left">Discount %</th>
                <th className="p-2 text-left">Batch</th>
                <th className="p-2 text-left">Expiry</th>
                <th className="p-2 text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p, i) => (
                <tr key={i} className="border-t">
                  {[
                    "name",
                    "brand",
                    "manufacturer",
                    "category",
                    "subcategory",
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
                    ["price", "number"],
                    ["costPrice", "number"],
                    ["stock", "number"],
                    ["gstPercentage", "number"],
                    ["discountPercentage", "number"],
                  ].map(([f, type]) => (
                    <td key={f} className="p-2 w-20">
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
                      className="border rounded p-1 w-full"
                      value={p.batchNumber}
                      onChange={(e) =>
                        updateProductField(i, "batchNumber", e.target.value)
                      }
                    />
                  </td>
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
        </div>
      )}

      {/* Save */}
      <button
        onClick={handleSave}
        disabled={saving}
        className={`w-full py-3 rounded text-white font-medium transition-all duration-150 ${
          saving
            ? "bg-gray-400 cursor-not-allowed"
            : "bg-brand-600 hover:bg-brand-700"
        }`}
      >
        {saving ? (
          <span className="flex items-center justify-center gap-2">
            <BiLoaderAlt className="animate-spin" /> Adding Products...
          </span>
        ) : (
          "Save All Products"
        )}
      </button>
    </div>
  );
}
