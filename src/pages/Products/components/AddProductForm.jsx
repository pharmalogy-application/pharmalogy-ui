// src/pages/components/AddProductForm.jsx
import axios from "../../../api/axiosInstance";
import { useEffect, useRef, useState, useCallback } from "react";
import { UploadButton } from "../../../lib/utils/uploadthing";
import { BiUpload } from "react-icons/bi";

/**
 * AddProductForm
 *
 * - Props:
 *    onClose(): close modal
 *    onProductAdded(product): callback after successfully adding product
 *
 * - Behavior:
 *    - Top: Master product search (debounced, min 3 chars)
 *    - Search dropdown: shows paginated results, infinite scroll
 *    - Selecting a result prefills form fields (editable)
 *    - Submit posts to /api/products/add (same as original)
 */

const API_BASE = "/api";

const AddProductForm = ({ onClose, onProductAdded }) => {
  const [form, setForm] = useState({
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
  });

  const [image, setImage] = useState(null); // {url,key,name,size,type} | null
  const [loading, setLoading] = useState(false);

  // keep track of whether user selected a master product
  const [selectedMaster, setSelectedMaster] = useState(null);

  // If user selects a master product, we fill name/price/manufacturer/description/pack_size_label etc
  const applyMasterToForm = (master) => {
    // master may have properties like name, price(₹), manufacturer_name, short_composition1, pack_size_label
    setSelectedMaster(master);
    setForm((prev) => ({
      ...prev,
      name: master.name || prev.name,
      price: master["price(₹)"] ? String(master["price(₹)"]) : prev.price,
      brand: master.manufacturer_name || prev.brand,
      manufacturer: master.manufacturer_name || prev.manufacturer,
      description:
        (master.short_composition1 || "") +
        (master.short_composition2 ? " " + master.short_composition2 : ""),
    }));
  };

  // Clear selection (user wants to ignore master)
  const clearMasterSelection = () => {
    setSelectedMaster(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price) || 0,
        costPrice: Number(form.costPrice) || 0,
        discountPercentage: Number(form.discountPercentage) || 0,
        gstPercentage: Number(form.gstPercentage) || 0,
        stock: Number(form.stock) || 0,
        subUnits: form.cutSelling ? Number(form.subUnits || 0) : 0,
        pricePerUnit: form.cutSelling ? Number(form.pricePerUnit || 0) : 0,
        image: image
          ? {
              url: image.url,
              key: image.key,
              name: image.name,
              size: image.size,
              type: image.type,
            }
          : null,
        // optionally include a link to the master product id if selected
        masterProductId: selectedMaster?._id || null,
      };

      const { data } = await axios.post(`${API_BASE}/products/add`, payload, {
        withCredentials: true,
      });

      onProductAdded(data.product);
      onClose();
    } catch (err) {
      console.error(err);
      alert(err?.response?.data?.message || "Could not add product");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center backdrop-blur-[1.5px] z-50">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-2xl p-6">
        <div className="flex items-start justify-between mb-4">
          <h2 className="text-xl font-semibold text-brand-700">
            Add New Product
          </h2>
          <div className="flex items-center gap-2">
            {selectedMaster && (
              <button
                onClick={clearMasterSelection}
                type="button"
                className="text-sm text-gray-600 px-3 py-1 rounded bg-gray-100 hover:bg-gray-200"
                title="Clear selected master product"
              >
                Clear selection
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="text-sm text-gray-500 px-3 py-1 rounded hover:bg-gray-100"
            >
              Close
            </button>
          </div>
        </div>

        {/* Master Product Search component */}
        <MasterProductSearch onSelect={applyMasterToForm} apiBase={API_BASE} />

        <form className="space-y-4 mt-4" onSubmit={handleSubmit}>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Product Name"
              className="w-full border rounded-lg p-2"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <input
              type="text"
              placeholder="Brand"
              className="w-full border rounded-lg p-2"
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
            />
            <input
              type="text"
              placeholder="Manufacturer"
              className="w-full border rounded-lg p-2"
              value={form.manufacturer}
              onChange={(e) =>
                setForm({ ...form, manufacturer: e.target.value })
              }
            />
            <input
              type="text"
              placeholder="Pack size (optional)"
              className="w-full border rounded-lg p-2"
              value={form.packSize || ""}
              onChange={(e) => setForm({ ...form, packSize: e.target.value })}
            />
          </div>

          <textarea
            placeholder="Description / Composition"
            className="w-full border rounded-lg p-2"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />

          <div className="grid grid-cols-3 gap-3">
            <input
              type="number"
              placeholder="Price"
              className="w-full border rounded-lg p-2"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              required
            />
            <input
              type="number"
              placeholder="Cost Price"
              className="w-full border rounded-lg p-2"
              value={form.costPrice}
              onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
              required
            />
            <input
              type="number"
              placeholder="Stock"
              className="w-full border rounded-lg p-2"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              required
            />
          </div>

          {/* ----  IMAGE  ---- */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Product image
            </label>
            <div className="relative border-2 border-gray-500 border-dashed p-2 rounded-md">
              <UploadButton
                endpoint="media"
                onClientUploadComplete={(res) => {
                  setImage(res[0]);
                }}
                onUploadError={() => alert("Upload failed")}
                className="w-full"
              />
              {image && (
                <p className="text-xs text-green-600 mt-1">✅ {image.name}</p>
              )}
              {!image && (
                <BiUpload className="absolute bottom-1/2 left-1/2 size-9 text-gray-500" />
              )}
            </div>
          </div>

          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-lg bg-brand-600 text-white hover:bg-brand-700"
            >
              {loading ? "Adding..." : "Add Product"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddProductForm;

/* -------------------------------------------------------------------------- */
/* ----------------------- MasterProductSearch Component --------------------- */
/* -------------------------------------------------------------------------- */

/**
 * MasterProductSearch
 *
 * Props:
 *  - onSelect(masterProductObject)
 *  - apiBase (string) - e.g. "/api"
 *
 * Behavior:
 *  - Debounced search input (min 3 chars)
 *  - Hits `${apiBase}/products/masterProducts?name=${q}&page=${page}&limit=10`
 *  - Shows dropdown with results
 *  - Infinite scroll: when bottom visible, loads next page
 *  - Clicking a result calls onSelect(result) and closes dropdown
 *
 * Notes:
 *  - This is intentionally implemented inside this file for easy copy/paste,
 *    but is reusable and can be moved to its own file.
 */

function MasterProductSearch({ onSelect, apiBase }) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [results, setResults] = useState([]); // accumulated results
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [open, setOpen] = useState(false);
  const observerRef = useRef(null);
  const sentinelRef = useRef(null);
  const dropdownRef = useRef(null);

  // debounce query (500ms)
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 500);
    return () => clearTimeout(t);
  }, [query]);

  // fetch when debouncedQuery changes (only if length >= 3)
  useEffect(() => {
    if (!debouncedQuery || debouncedQuery.length < 3) {
      setResults([]);
      setPage(1);
      setTotalPages(null);
      return;
    }
    // reset
    setLoading(true);
    setResults([]);
    setPage(1);
    setTotalPages(null);

    const fetchPage = async (p = 1) => {
      try {
        const limit = 10;
        const res = await axios.get(
          `${apiBase}/products/masterProducts?name=${encodeURIComponent(
            debouncedQuery
          )}&page=${p}&limit=${limit}`,
          { withCredentials: true }
        );
        const respData = res.data;
        // The API returns list in respData.data
        setResults(respData.data || []);
        setTotalPages(respData.totalPages || null);
        setPage(p);
        setOpen(true);
      } catch (err) {
        console.error("MasterProducts search failed:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchPage(1);
  }, [debouncedQuery, apiBase]);

  // load more when page changes triggered by intersection observer
  const loadMore = useCallback(
    async (nextPage) => {
      if (!debouncedQuery || debouncedQuery.length < 3) return;
      if (totalPages && nextPage > totalPages) return;
      setLoadingMore(true);
      try {
        const limit = 10;
        const res = await axios.get(
          `${apiBase}/products/masterProducts?name=${encodeURIComponent(
            debouncedQuery
          )}&page=${nextPage}&limit=${limit}`,
          { withCredentials: true }
        );
        const respData = res.data;
        setResults((prev) => [...prev, ...(respData.data || [])]);
        setPage(nextPage);
        setTotalPages(respData.totalPages || null);
      } catch (err) {
        console.error("Failed loading more master products:", err);
      } finally {
        setLoadingMore(false);
      }
    },
    [debouncedQuery, apiBase, totalPages]
  );

  // IntersectionObserver for infinite scroll sentinel
  useEffect(() => {
    if (!sentinelRef.current) return;
    if (observerRef.current) observerRef.current.disconnect();

    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !loadingMore && !loading) {
            // load next page
            const nextPage = page + 1;
            if (!totalPages || nextPage <= totalPages) {
              loadMore(nextPage);
            }
          }
        });
      },
      { root: dropdownRef.current, threshold: 0.1 }
    );

    observerRef.current.observe(sentinelRef.current);

    return () => observerRef.current && observerRef.current.disconnect();
  }, [page, loadMore, loadingMore, loading, totalPages]);

  // click outside to close dropdown
  useEffect(() => {
    const onDocClick = (e) => {
      if (!dropdownRef.current) return;
      if (!dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, []);

  const handleSelect = (item) => {
    onSelect(item);
    setOpen(false);
  };

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        Search Products To Add
      </label>

      <div className="relative">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Type at least 3 characters to search..."
          className="w-full border rounded-lg p-2"
        />

        {/* dropdown */}
        {open && (
          <div
            ref={dropdownRef}
            className="absolute z-40 mt-2 w-full bg-white border rounded-lg shadow max-h-64 overflow-auto"
          >
            {loading && (
              <div className="p-3 text-center text-sm text-gray-500">
                Searching...
              </div>
            )}

            {!loading && results.length === 0 && (
              <div className="p-3 text-center text-sm text-gray-500">
                No results
              </div>
            )}

            <div className="divide-y">
              {results.map((r) => (
                <button
                  key={r._id}
                  onClick={() => handleSelect(r)}
                  className="w-full text-left p-3 hover:bg-gray-50 flex gap-3"
                >
                  <div className="flex-1">
                    <div className="font-medium text-sm">{r.name}</div>
                    <div className="text-xs text-gray-500 mt-1">
                      {r.manufacturer_name} · {r.pack_size_label || ""}
                    </div>
                  </div>
                  <div className="text-sm text-gray-700">
                    ₹{r["price(₹)"] || "-"}
                  </div>
                </button>
              ))}
            </div>

            {/* sentinel for infinite scroll */}
            <div ref={sentinelRef} className="p-2 text-center">
              {loadingMore ? (
                <div className="text-xs text-gray-500">Loading more...</div>
              ) : totalPages && page >= totalPages ? (
                <div className="text-xs text-gray-400">End of results</div>
              ) : (
                <div className="text-xs text-gray-400">Scroll to load more</div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
