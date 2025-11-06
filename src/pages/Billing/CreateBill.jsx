import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { BiSearch, BiX, BiLoaderAlt, BiArrowFromRight } from "react-icons/bi";
import { useNavigate } from "react-router-dom";

const API_BASE = "/api";
const PAGE_SIZE = 10;

export default function CreateBill() {
  const navigate = useNavigate();

  /* ---------------- Customer ---------------- */
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerResults, setCustomerResults] = useState([]);
  const [loadingCustomer, setLoadingCustomer] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerDropdownOpen, setCustomerDropdownOpen] = useState(false);
  const [ignoreFocusOnce, setIgnoreFocusOnce] = useState(false);
  const [customerPage, setCustomerPage] = useState(1);
  const [customerHasMore, setCustomerHasMore] = useState(true);
  const customerObserverRef = useRef(null);
  const customerCancelSource = useRef(null);
  const customerRef = useRef(null);

  /* ---------------- Product ---------------- */
  const [productSearch, setProductSearch] = useState("");
  const [productResults, setProductResults] = useState([]);
  const [loadingProduct, setLoadingProduct] = useState(false);
  const [productDropdownOpen, setProductDropdownOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const observerRef = useRef(null);
  const productRef = useRef(null);
  const cancelSource = useRef(null);

  /* ---------------- Bill ---------------- */
  const [products, setProducts] = useState([]);
  const [paymentMode, setPaymentMode] = useState("Cash");
  const [prescribingDoctor, setPrescribingDoctor] = useState("");
  const [creating, setCreating] = useState(false);

  /* ---------------- Click outside to close ---------------- */
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (customerRef.current && !customerRef.current.contains(e.target))
        setCustomerDropdownOpen(false);
      if (productRef.current && !productRef.current.contains(e.target))
        setProductDropdownOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  /* ---------------- Customer search (infinite scroll) ---------------- */
  useEffect(() => {
    if (customerSearch.trim().length < 2) {
      setCustomerResults([]);
      setCustomerPage(1);
      setCustomerHasMore(true);
      return;
    }

    const delay = setTimeout(() => {
      setCustomerPage(1);
      setCustomerHasMore(true);
      setCustomerResults([]);
      fetchCustomers(1, true);
    }, 400);

    return () => clearTimeout(delay);
  }, [customerSearch]);

  const fetchCustomers = async (pageToFetch = 1, fresh = false) => {
    if (loadingCustomer) return;
    if (!customerHasMore && !fresh) return;

    try {
      setLoadingCustomer(true);
      if (customerCancelSource.current) customerCancelSource.current.cancel();
      customerCancelSource.current = axios.CancelToken.source();

      const { data } = await axios.get(`${API_BASE}/customers`, {
        params: {
          name: customerSearch,
          page: pageToFetch,
          limit: PAGE_SIZE,
        },
        withCredentials: true,
        cancelToken: customerCancelSource.current.token,
      });

      const list = data?.data || [];
      setCustomerResults((prev) => (fresh ? list : [...prev, ...list]));
      setCustomerHasMore(list.length >= PAGE_SIZE);
      setCustomerDropdownOpen(true);
    } catch (err) {
      if (!axios.isCancel(err)) console.error("Customer fetch failed:", err);
    } finally {
      setLoadingCustomer(false);
    }
  };

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first.isIntersecting && customerHasMore && !loadingCustomer) {
          setCustomerPage((prev) => prev + 1);
        }
      },
      { threshold: 1 }
    );

    const current = customerObserverRef.current;
    if (current) observer.observe(current);
    return () => observer.disconnect();
  }, [customerHasMore, loadingCustomer]);

  useEffect(() => {
    if (customerPage > 1) fetchCustomers(customerPage);
  }, [customerPage]);

  const handleSelectCustomer = (cust) => {
    setSelectedCustomer({
      name: cust.name,
      mobile: cust.mobile,
      email: cust.email,
    });
    setCustomerSearch(cust.name);
    setCustomerDropdownOpen(false);
    setIgnoreFocusOnce(true);
  };

  /* ---------------- Product search (infinite scroll) ---------------- */
  useEffect(() => {
    if (productSearch.trim().length < 3) {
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

  const fetchProducts = async (pageToFetch = 1, isFreshSearch = false) => {
    if (loadingProduct) return;
    if (!hasMore && !isFreshSearch) return;

    try {
      setLoadingProduct(true);

      if (cancelSource.current) cancelSource.current.cancel();
      cancelSource.current = axios.CancelToken.source();

      const [stockRes, masterRes] = await Promise.all([
        axios.get(`${API_BASE}/products`, {
          params: { name: productSearch, page: pageToFetch, limit: PAGE_SIZE },
          withCredentials: true,
          cancelToken: cancelSource.current.token,
        }),
        axios.get(`${API_BASE}/products/masterProducts`, {
          params: { name: productSearch, page: pageToFetch, limit: PAGE_SIZE },
          withCredentials: true,
          cancelToken: cancelSource.current.token,
        }),
      ]);

      const stock = stockRes.data?.data || [];
      const master = masterRes.data?.data || [];

      const combined = [
        ...stock.map((p) => ({ ...p, type: "stock" })),
        ...master.map((p) => ({ ...p, type: "master" })),
      ];

      setProductResults((prev) =>
        isFreshSearch ? combined : [...prev, ...combined]
      );
      setHasMore(combined.length >= PAGE_SIZE);
      setProductDropdownOpen(true);
    } catch (err) {
      if (!axios.isCancel(err)) console.error("Product fetch failed:", err);
    } finally {
      setLoadingProduct(false);
    }
  };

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

  /* ---------------- Product handlers ---------------- */
  const handleSelectProduct = (p) => {
    // Detect source type
    const type = p.type || (p.stock !== undefined ? "stock" : "master");

    const newP = {
      type,
      _id: p._id, // keep productId reference for stock items
      name: p.name,
      batchNumber: p.batchNumber || "",
      expiryDate: p.expiryDate
        ? new Date(p.expiryDate).toISOString().split("T")[0]
        : "",
      scheme: "",
      packing: p.pack_size_label || "",
      costPrice:
        type === "stock"
          ? p.costPrice
          : p.costPrice || parseFloat(p["rate(₹)"]) || 0,
      price:
        type === "stock" ? p.price : p.price || parseFloat(p["price(₹)"]) || 0,
      quantitySold: 1,
      discount: p.discountPercentage || 0,
      gst: p.gstPercentage || 0,
      totalAmount:
        (type === "stock" ? p.price : p.price || parseFloat(p["price(₹)"])) ||
        0,
    };

    setProducts((prev) => [...prev, newP]);
    setProductDropdownOpen(false);
    setProductSearch("");
  };

  const handleNewCustomProduct = () => {
    setProducts((prev) => [
      ...prev,
      {
        type: "custom",
        name: "",
        batchNumber: "",
        expiryDate: "",
        scheme: "",
        packing: "",
        costPrice: 0,
        price: 0,
        quantitySold: 1,
        discount: 0,
        gst: 0,
        totalAmount: 0,
      },
    ]);
    setProductDropdownOpen(false);
    setProductSearch("");
  };

  /* ---------------- Update product inline ---------------- */
  const updateProductField = (index, field, value) => {
    setProducts((prev) =>
      prev.map((p, i) => {
        if (i === index) {
          const updated = { ...p, [field]: value };
          const subtotal =
            (updated.price || 0) *
            (updated.quantitySold || 1) *
            (1 - (updated.discount || 0) / 100);
          updated.totalAmount = Number(subtotal.toFixed(2));
          return updated;
        }
        return p;
      })
    );
  };

  const removeProduct = (index) =>
    setProducts((prev) => prev.filter((_, i) => i !== index));

  /* ---------------- Create Bill ---------------- */
  const handleCreateBill = async () => {
    if (!selectedCustomer?.name) return alert("Select or add a customer");
    if (products.length === 0) return alert("Add at least one product");

    setCreating(true);
    try {
      const totalAmount = products.reduce(
        (sum, p) => sum + (p.totalAmount || 0),
        0
      );

      const payload = {
        customer: selectedCustomer,
        prescribingDoctor,
        paymentMode,
        totalAmount,
        products: products.map((p) => {
          /* 1.  inventory product  */
          if (p.type === "stock") {
            return {
              productId: p._id,
              quantitySold: p.quantitySold,
              costPrice: Number(p.costPrice ?? 0), // ⬅️⬅️⬅️
            };
          }

          /* 2.  master or custom  */
          return {
            productId:
              p.type === "master"
                ? `MASTER-${p.name}`
                : `TEMP-${
                    p.name || `CUSTOM-${Math.random().toString(36).slice(2)}`
                  }`,
            name: p.name,
            scheme: p.scheme,
            packing: p.packing,
            batchNumber: p.batchNumber,
            expiryDate: p.expiryDate,
            price: Number(p.price || 0),
            costPrice: Number(p.costPrice ?? 0), // ⬅️⬅️⬅️
            quantitySold: Number(p.quantitySold || 1),
            discount: Number(p.discount || 0),
            gst: Number(p.gst || 0),
            totalAmount: Number(p.totalAmount || 0),
          };
        }),
      };

      await axios.post(`${API_BASE}/bills/generate`, payload, {
        withCredentials: true,
      });

      alert("✅ Bill generated successfully!");
      navigate("/billing");
    } catch (err) {
      console.error("Bill creation failed:", err);
      alert(err?.response?.data?.message || "Failed to create bill");
    } finally {
      setCreating(false);
    }
  };

  /* ---------------- UI ---------------- */
  return (
    <div className="w-full mx-auto">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold text-brand-700">
          Create New Bill
        </h1>
        <button
          onClick={() => navigate("/billing/all-bills")}
          className="flex items-center gap-1 px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
        >
          <BiArrowFromRight /> View All Bills
        </button>
      </div>

      {/* CUSTOMER SECTION */}
      <div className="mb-8" ref={customerRef}>
        <label className="block text-lg font-medium mb-2">
          Customer Details
        </label>
        <div className="relative">
          <div className="flex items-center border rounded p-2">
            <BiSearch className="text-gray-500 mr-2" />
            <input
              type="text"
              placeholder="Search customer..."
              className="flex-1 outline-none"
              value={customerSearch}
              onChange={(e) => {
                setCustomerSearch(e.target.value);
                setSelectedCustomer(null);
              }}
              onFocus={() => {
                if (!ignoreFocusOnce) setCustomerDropdownOpen(true);
                setIgnoreFocusOnce(false);
              }}
            />
          </div>

          {customerDropdownOpen && (
            <div className="absolute w-full mt-1 bg-white border rounded shadow-lg max-h-64 overflow-y-auto z-20">
              {customerResults.length === 0 && !loadingCustomer ? (
                <div className="p-3 text-center text-sm text-gray-500">
                  {customerSearch.length < 2
                    ? "Start typing customer's name"
                    : "No customers found"}
                </div>
              ) : (
                <>
                  {customerResults.map((c, idx) => (
                    <div
                      key={`${c._id}-${idx}`}
                      className="p-2 hover:bg-gray-100 cursor-pointer flex justify-between text-sm"
                      onClick={() => handleSelectCustomer(c)}
                    >
                      <span>{c.name}</span>
                      <span className="text-gray-500">{c.mobile}</span>
                    </div>
                  ))}
                  {loadingCustomer && (
                    <div className="p-3 text-center text-gray-400 text-sm">
                      <BiLoaderAlt className="inline animate-spin mr-1" />
                      Loading more...
                    </div>
                  )}
                  <div ref={customerObserverRef} className="h-4" />
                </>
              )}
              <div
                className="sticky bottom-0 bg-gray-50 border-t text-blue-600 hover:bg-blue-50 cursor-pointer text-sm text-center py-2"
                onClick={() => {
                  setSelectedCustomer({
                    name: customerSearch,
                    mobile: "",
                    email: "",
                  });
                  setCustomerDropdownOpen(false);
                }}
              >
                <button>+ New Customer</button>
              </div>
            </div>
          )}
        </div>

        {selectedCustomer && (
          <div className="grid md:grid-cols-3 gap-3 mt-3">
            <input
              className="border rounded p-2"
              placeholder="Name"
              value={selectedCustomer.name}
              onChange={(e) =>
                setSelectedCustomer((prev) => ({
                  ...prev,
                  name: e.target.value,
                }))
              }
            />
            <input
              className="border rounded p-2"
              placeholder="Mobile"
              value={selectedCustomer.mobile}
              onChange={(e) =>
                setSelectedCustomer((prev) => ({
                  ...prev,
                  mobile: e.target.value,
                }))
              }
            />
            <input
              className="border rounded p-2"
              placeholder="Email"
              value={selectedCustomer.email}
              onChange={(e) =>
                setSelectedCustomer((prev) => ({
                  ...prev,
                  email: e.target.value,
                }))
              }
            />
          </div>
        )}
      </div>

      {/* PRODUCT SECTION */}
      <div className="mb-8" ref={productRef}>
        <label className="block text-lg font-medium mb-2">Add Products</label>
        <div className="relative">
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
            <div
              className="absolute w-full mt-1 bg-white border rounded shadow-lg max-h-64 overflow-y-auto z-20"
              ref={productRef}
            >
              {productResults.length === 0 && !loadingProduct ? (
                <div className="p-3 text-center text-gray-500 text-sm">
                  {productSearch.length < 3
                    ? "Start typing to search products..."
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
                      {p.type === "stock" ? (
                        <span className="text-green-600 text-xs">
                          In Stock ({p.stock})
                        </span>
                      ) : (
                        <span className="text-red-500 text-xs">
                          Not in stock
                        </span>
                      )}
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
              <div className="sticky bottom-0 bg-gray-50 border-t text-blue-600 hover:bg-blue-50 cursor-pointer text-sm text-center py-2">
                <button onClick={handleNewCustomProduct}>+ New Product</button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* PRODUCT TABLE */}
      {products.length > 0 && (
        <div className="overflow-x-auto mb-6 border rounded-lg">
          <table className="w-full text-sm border-collapse">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-2 text-left">Product</th>
                <th className="p-2 text-left">Batch No</th>
                <th className="p-2 text-left">Expiry</th>
                <th className="p-2 text-left">Qty</th>
                <th className="p-2 text-left">Rate</th>
                <th className="p-2 text-left">Price</th>
                <th className="p-2 text-left">Disc%</th>
                <th className="p-2 text-left">GST%</th>
                <th className="p-2 text-right">Total</th>
                <th className="p-2 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p, i) => (
                <tr key={i} className="border-t">
                  <td className="p-2">
                    <input
                      className="border rounded p-1 w-full"
                      value={p.name}
                      onChange={(e) =>
                        updateProductField(i, "name", e.target.value)
                      }
                    />
                  </td>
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
                  <td className="p-2 w-24">
                    <input
                      type="number"
                      className="border rounded p-1 w-full text-center"
                      value={p?.costPrice}
                      onChange={(e) =>
                        updateProductField(
                          i,
                          "costPrice",
                          Number(e.target.value)
                        )
                      }
                    />
                  </td>
                  <td className="p-2 w-24">
                    <input
                      type="number"
                      className="border rounded p-1 w-full text-center"
                      value={p.price}
                      onChange={(e) =>
                        updateProductField(i, "price", Number(e.target.value))
                      }
                    />
                  </td>
                  <td className="p-2 w-24">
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
                  <td className="p-2 w-24">
                    <input
                      type="number"
                      className="border rounded p-1 w-full text-center"
                      value={p.gst}
                      onChange={(e) =>
                        updateProductField(i, "gst", Number(e.target.value))
                      }
                    />
                  </td>
                  <td className="p-2 text-right font-semibold">
                    ₹{p.totalAmount.toFixed(2)}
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

      {/* DOCTOR + PAYMENT */}
      <div className="grid md:grid-cols-2 gap-3 mb-6">
        <input
          className="border rounded p-2"
          placeholder="Prescribing Doctor"
          value={prescribingDoctor}
          onChange={(e) => setPrescribingDoctor(e.target.value)}
        />
        <select
          className="border rounded p-2"
          value={paymentMode}
          onChange={(e) => setPaymentMode(e.target.value)}
        >
          <option>Cash</option>
          <option>UPI</option>
          <option>Card</option>
          <option>Other</option>
        </select>
      </div>

      {/* CREATE BILL */}
      <button
        onClick={handleCreateBill}
        disabled={creating}
        className={`w-full py-3 rounded text-white font-medium transition-all duration-150 ${
          creating
            ? "bg-gray-400 cursor-not-allowed"
            : "bg-brand-600 hover:bg-brand-700"
        }`}
      >
        {creating ? (
          <span className="flex items-center justify-center gap-2">
            <BiLoaderAlt className="animate-spin" /> Creating Bill...
          </span>
        ) : (
          "Generate Bill"
        )}
      </button>
    </div>
  );
}
