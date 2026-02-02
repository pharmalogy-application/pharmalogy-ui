// src/pages/Billing/CreateBill.jsx
import { useState, useEffect, useRef } from "react";
import axiosInstance from "../../api/axiosInstance";
import axios from "axios"; // for CancelToken
import {
  BiSearch,
  BiX,
  BiLoaderAlt,
  BiArrowFromRight,
  BiPlusCircle,
} from "react-icons/bi";
import { useNavigate } from "react-router-dom";
import { ping } from "../../components";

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
  const [billingDate, setBillingDate] = useState(
    new Date().toISOString().split("T")[0]
  );

  /* ---------------- Grand total ---------------- */

  const [overrideTotal, setOverrideTotal] = useState("");

  //drafting the progress

  const restoredRef = useRef(false);

  /* ---------------- Restore draft on mount ---------------- */
  const confirmShownRef = useRef(false);

  useEffect(() => {
    if (confirmShownRef.current) return; // block second call
    confirmShownRef.current = true;

    const draft = localStorage.getItem("billing_draft");
    if (!draft) return;

    const parsed = JSON.parse(draft);

    const shouldRestore = window.confirm(
      "You have an unsaved bill in progress. Restore it?"
    );

    if (shouldRestore) {
      restoredRef.current = true;
      setSelectedCustomer(parsed.selectedCustomer || null);
      setProducts(parsed.products || []);
      setPaymentMode(parsed.paymentMode || "Cash");
      setPrescribingDoctor(parsed.prescribingDoctor || "");
      setBillingDate(
        parsed.billingDate || new Date().toISOString().split("T")[0]
      );
    } else {
      localStorage.removeItem("billing_draft");
    }
  }, []);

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

  //Drafting the progress-

  useEffect(() => {
    // Skip first save after restore
    if (restoredRef.current) {
      restoredRef.current = false;
      return;
    }

    // Avoid saving empty draft initially
    if (products.length === 0 && !selectedCustomer) return;

    const draft = {
      selectedCustomer,
      products,
      paymentMode,
      prescribingDoctor,
      billingDate,
    };

    localStorage.setItem("billing_draft", JSON.stringify(draft));
  }, [selectedCustomer, products, paymentMode, prescribingDoctor, billingDate]);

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
    }, 350);

    return () => clearTimeout(delay);
  }, [customerSearch]);

  const fetchCustomers = async (pageToFetch = 1, fresh = false) => {
    if (loadingCustomer) return;
    if (!customerHasMore && !fresh) return;

    try {
      setLoadingCustomer(true);
      if (customerCancelSource.current) customerCancelSource.current.cancel();
      customerCancelSource.current = axios.CancelToken.source();

      const { data } = await axiosInstance.get(`${API_BASE}/customers`, {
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
    }, 350);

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
        axiosInstance.get(`${API_BASE}/products`, {
          params: { name: productSearch, page: pageToFetch, limit: PAGE_SIZE },
          withCredentials: true,
          cancelToken: cancelSource.current.token,
        }),
        axiosInstance.get(`${API_BASE}/products/masterProducts`, {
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
    const isStock = p.type === "stock";

    // derive units per pack
    const unitsPerPack =
      Number(p.subUnits) ||
      Number(p.unitsPerPack) ||
      Number((p.pack && String(p.pack).split("x")[1]) || 1);

    // price per unit
    const unitPrice =
      Number(p.pricePerUnit) ||
      (Number(p.price) && unitsPerPack > 0
        ? Number(p.price) / unitsPerPack
        : 0);

    const qty = 1;
    const discountValue = Number(p.discountPercentage || p.discount || 0);
    const discountFactor = 1 - discountValue / 100;

    const lineTotal = Number((unitPrice * qty * discountFactor).toFixed(2));

    const newProduct = {
      type: isStock ? "stock" : p.type || "master",
      productId: p._id || null,

      name: p.name || "",
      batchNumber: p.batchNumber || "",
      expiryDate: p.expiryDate ? p.expiryDate.split("T")[0] : "",
      gst: Number(p.gstPercentage || p.gst || 0),
      discount: discountValue,

      unitsPerPack: Number(unitsPerPack),
      remainingUnits: Number(p.remainingUnits ?? p.stockUnits ?? 0),

      // selling (existing)
      pricePerUnit: Number(unitPrice),
      quantitySold: qty,

      // NEW FIELD: costPrice (pack-level)
      costPrice: isStock ? Number(p.costPrice || 0) : 0, // master/custom user will fill

      // computed
      totalAmount: lineTotal,

      packs: isStock ? undefined : 1,
      isStock,
    };

    setProducts((prev) => [...prev, newProduct]);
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
        price: 0,
        pricePerUnit: 0,
        quantitySold: 1,
        discount: 0,
        gst: 0,
        unitsPerPack: 1,
        packs: 1,
        costPrice: 0, // <-- REQUIRED for correct per-unit calculation
        totalAmount: 0,
      },
    ]);
    setProductDropdownOpen(false);
    setProductSearch("");
  };

  /* ---------------- Update product inline ---------------- */
  const updateProductField = (index, field, rawValue) => {
    setProducts((prev) =>
      prev.map((p, i) => {
        if (i !== index) return p;

        const updated = { ...p, [field]: rawValue };

        const qty = Number(updated.quantitySold || 0);
        const unitPrice = Number(updated.pricePerUnit || 0);
        const discount = Number(updated.discount || 0);
        const discountFactor = 1 - discount / 100;

        // Recalculate unitsPerPack if needed
        // Recalculate unitsPerPack ONLY for non-stock products
        if (
          !updated.isStock &&
          (field === "quantitySold" || field === "packs")
        ) {
          const qty = Number(updated.quantitySold || 0);
          const packs = Number(updated.packs || 1);
          if (packs > 0) updated.unitsPerPack = qty / packs;
        }

        // Recalculate cost per unit
        if (
          field === "unitsPerPack" ||
          field === "costPrice" ||
          field === "quantitySold" ||
          field === "packs"
        ) {
          const units = Number(updated.unitsPerPack || 1);
          const cost = Number(updated.costPrice || 0);
          updated.costPricePerUnit =
            units > 0 ? Number((cost / units).toFixed(4)) : 0;
        }

        // 🔥 Recalculate Total based on discount changes
        updated.totalAmount = Number(
          (unitPrice * qty * discountFactor).toFixed(2)
        );

        return updated;
      })
    );
  };

  const removeProduct = (index) =>
    setProducts((prev) => prev.filter((_, i) => i !== index));

  /* ---------------- Create Bill ---------------- */
  const computeGrandTotal = () =>
    products.reduce((sum, p) => sum + Number(p.totalAmount || 0), 0);
  const displayedTotal =
    overrideTotal !== "" ? Number(overrideTotal) : computeGrandTotal();

  const handleCreateBill = async () => {
    if (!selectedCustomer?.name) return alert("Select or add a customer");
    if (products.length === 0) return alert("Add at least one product");

    // validate quantities (non-negative, not exceed remaining if present)
    for (const p of products) {
      if (Number(p.quantitySold || 0) <= 0) {
        return alert(`Quantity must be > 0 for product "${p.name || ""}"`);
      }
      if (
        p.remainingUnits !== undefined &&
        Number(p.quantitySold) > Number(p.remainingUnits)
      ) {
        const ok = window.confirm(
          `${p.name} has only ${p.remainingUnits} units available. Proceed to sell ${p.quantitySold} units?`
        );
        if (!ok) return;
      }
    }

    setCreating(true);
    try {
      const computed = computeGrandTotal();
      const totalAmount =
        overrideTotal !== "" ? Number(overrideTotal) : computed;
      const payload = {
        customer: selectedCustomer,
        prescribingDoctor,
        paymentMode,
        billingDate,
        totalAmount,
        products: products.map((p) => {
          if (p.type === "stock") {
            return {
              productId: p.productId,
              quantitySold: Number(p.quantitySold),
            };
          }

          // ⬇⬇ REPLACE THIS CUSTOM/Master RETURN WITH THE FIXED VERSION
          return {
            name: p.name,
            quantitySold: Number(p.quantitySold),

            // selling price per unit
            pricePerUnit: Number(p.pricePerUnit || 0),

            // cost price per unit (correct from frontend)
            costPricePerUnit: Number(
              (Number(p.costPrice || 0) / Number(p.unitsPerPack || 1)).toFixed(
                4
              )
            ),

            discount: Number(p.discount || 0),
            gst: Number(p.gst || 0),
            batchNumber: p.batchNumber,
            expiryDate: p.expiryDate,
          };
        }),
      };

      await axiosInstance.post(`${API_BASE}/bills/generate`, payload, {
        withCredentials: true,
      });

      alert("✅ Bill generated successfully!");
      localStorage.removeItem("billing_draft");
      navigate("/billing/all-bills");
    } catch (err) {
      console.error("Bill creation failed:", err);
      alert(err?.response?.data?.message || "Failed to create bill");
    } finally {
      setCreating(false);
    }
  };

  const computeProfit = () => {
    return products.reduce((total, p) => {
      const qty = Number(p.quantitySold || 0);

      // Selling price AFTER discount
      const discount = Number(p.discount || 0);
      const discountFactor = 1 - discount / 100;
      const sell = Number(p.pricePerUnit || 0) * discountFactor;

      // Cost per unit
      const cost = Number(
        (Number(p.costPrice || 0) / Number(p.unitsPerPack || 1)).toFixed(4)
      );

      const lineProfit = (sell - cost) * qty;
      return total + lineProfit;
    }, 0);
  };

  const totalProfit = computeProfit();

  useEffect(() => {
    return () => {
      const draft = localStorage.getItem("billing_draft");
      if (draft) ping.success("Your progress was saved locally ✅");
    };
  }, []);

  /* ---------------- UI ---------------- */
  return (
    <div className="w-full mx-auto">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold text-brand-700">
          Create New Bill
        </h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate("/billing/all-bills")}
            className="flex items-center gap-1 px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
          >
            <BiArrowFromRight /> View All Bills
          </button>
          <button
            onClick={() => handleNewCustomProduct()}
            className="flex items-center gap-1 px-3 py-2 bg-green-100 text-green-700 rounded hover:bg-green-200"
          >
            <BiPlusCircle /> Add Custom Product
          </button>
        </div>
      </div>

      {/* CUSTOMER SECTION */}
      <div className="mb-6" ref={customerRef}>
        <label className="block text-lg font-medium mb-2">Customer</label>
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
            {selectedCustomer && (
              <button
                onClick={() => {
                  setSelectedCustomer(null);
                  setCustomerSearch("");
                }}
                className="ml-2 text-red-500"
                title="Clear"
              >
                <BiX />
              </button>
            )}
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
                      Loading...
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
                + New Customer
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
      <div className="mb-6" ref={productRef}>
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
            <button
              onClick={handleNewCustomProduct}
              className="ml-2 text-green-600"
              title="Add custom product"
            >
              <BiPlusCircle />
            </button>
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
                      <div>
                        <div className="font-medium">{p.name}</div>
                        {p.type === "stock" ? (
                          <div className="text-xs text-gray-500">
                            {`${
                              p.pack ||
                              (p.unitsPerPack ? `1 x ${p.unitsPerPack}` : "")
                            } | Batch: ${
                              p.batchNumber || "No batch no."
                            } | MRP:  ₹ ${p.price || "No MRP available"}`}
                          </div>
                        ) : (
                          <div className="text-xs text-gray-500">
                            {`${
                              p.short_composition1 || "No salt available"
                            } | ${
                              p.short_composition2 || "No another salt"
                            } | ${
                              p.pack_size_label || "No pack size available"
                            }`}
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

                  <div ref={observerRef} className="h-4" />
                </>
              )}

              <div className="sticky bottom-0 bg-gray-50 border-t text-blue-600 hover:bg-blue-50 cursor-pointer text-sm text-center py-2">
                + Add custom product
              </div>
            </div>
          )}
        </div>
      </div>

      {/* PRODUCT TABLE - Option A: Clean & Simple */}
      {products.length > 0 && (
        <div
          className="overflow-x-auto mb-6 border rounded-lg"
          style={{ maxHeight: "420px", overflowY: "auto" }}
        >
          <table className="w-full text-sm border-collapse">
            <thead className="bg-gray-100 sticky top-0 z-10">
              <tr>
                <th className="p-2 text-left">Product</th>
                <th className="p-2 text-left">Batch</th>
                <th className="p-2 text-left">Expiry</th>
                <th className="p-2 text-left">Units</th>
                <th className="p-2 text-left">Packs</th>
                <th className="p-2 text-left">Cost/Pack</th>
                <th className="p-2 text-left">Cost/Unit</th>
                <th className="p-2 text-left">MRP / Unit</th>
                <th className="p-2 text-left">Disc%</th>
                <th className="p-2 text-left">GST%</th>
                <th className="p-2 text-right">Line Total</th>
                <th className="p-2 text-center">Actions</th>
              </tr>
            </thead>

            <tbody>
              {products.map((p, i) => {
                const isStock = p.type === "stock";
                const unitsPerPack = Number(p.unitsPerPack || 1);
                const packs =
                  unitsPerPack > 0
                    ? Number(p.quantitySold || 0) / unitsPerPack
                    : 0;
                return (
                  <tr key={i} className="border-t">
                    {/* Product name */}
                    <td className="p-2">
                      <input
                        className="border rounded p-1 w-full"
                        value={p.name}
                        onChange={(e) =>
                          updateProductField(i, "name", e.target.value)
                        }
                      />
                    </td>

                    {/* Batch */}
                    <td className="p-2 w-36">
                      <input
                        className="border rounded p-1 w-full"
                        value={p.batchNumber || ""}
                        onChange={(e) =>
                          updateProductField(i, "batchNumber", e.target.value)
                        }
                      />
                    </td>

                    {/* Expiry */}
                    <td className="p-2 w-36">
                      <input
                        type="date"
                        className="border rounded p-1 w-full"
                        value={p.expiryDate || ""}
                        onChange={(e) =>
                          updateProductField(i, "expiryDate", e.target.value)
                        }
                      />
                    </td>

                    {/* Units (editable) */}
                    <td className="p-2 w-28">
                      <input
                        type="number"
                        min="0"
                        className="border rounded p-1 w-full text-center"
                        value={p.quantitySold}
                        onChange={(e) =>
                          updateProductField(i, "quantitySold", e.target.value)
                        }
                      />
                      {/* optional remaining hint */}
                      {p.remainingUnits !== undefined && (
                        <div className="text-xs text-gray-400 mt-1">
                          avail: {p.remainingUnits} units
                        </div>
                      )}
                    </td>

                    {/* Packs (auto, read-only) */}
                    <td className="p-2 text-center w-28">
                      {isStock ? (
                        // STOCK → auto-calculated packs
                        <span>
                          {isFinite(packs) ? packs.toFixed(2) : "0.00"}
                        </span>
                      ) : (
                        // CUSTOM / MASTER → packs is independent editable field
                        <input
                          type="number"
                          min="0"
                          className="border rounded p-1 w-full text-center"
                          value={p.packs}
                          onChange={(e) =>
                            updateProductField(i, "packs", e.target.value)
                          }
                        />
                      )}
                    </td>

                    {/* Cost Price (per pack, editable only for custom/master) */}
                    <td className="p-2 w-28">
                      <input
                        type="number"
                        className="border rounded p-1 w-full text-center"
                        value={p.costPrice || 0}
                        onChange={(e) =>
                          updateProductField(
                            i,
                            "costPrice",
                            Number(e.target.value)
                          )
                        }
                        disabled={p.isStock}
                      />
                    </td>

                    {/* Cost per unit (display only) */}
                    <td className="p-2 w-28 text-center">
                      {p.unitsPerPack > 0
                        ? Number(
                            (
                              Number(p.costPrice || 0) /
                              Number(p.unitsPerPack || 1)
                            ).toFixed(4)
                          )
                        : "0.0000"}
                    </td>

                    {/* Price per unit (read-only for stock, editable for custom/master) */}
                    <td className="p-2 w-36">
                      <input
                        type="number"
                        className="border rounded p-1 w-full text-center"
                        value={Number(p.pricePerUnit || 0)}
                        onChange={(e) =>
                          updateProductField(
                            i,
                            "pricePerUnit",
                            Number(e.target.value)
                          )
                        }
                        disabled={isStock}
                      />
                    </td>

                    {/* Discount% */}
                    <td className="p-2 w-28">
                      <input
                        type="number"
                        className="border rounded p-1 w-full text-center"
                        value={p.discount}
                        onChange={(e) =>
                          updateProductField(i, "discount", e.target.value)
                        }
                        disabled={isStock ? false : false}
                      />
                    </td>

                    {/* GST% */}
                    <td className="p-2 w-28">
                      <input
                        type="number"
                        className="border rounded p-1 w-full text-center"
                        value={p.gst}
                        onChange={(e) =>
                          updateProductField(i, "gst", e.target.value)
                        }
                        disabled={false}
                      />
                    </td>

                    {/* Line total (editable) */}
                    <td className="p-2 text-right font-semibold w-32">
                      <input
                        type="number"
                        className="border rounded p-1 w-full text-right"
                        value={p.totalAmount ?? ""}
                        onChange={(e) => {
                          const newLineTotal = Number(e.target.value || 0);

                          setProducts((prev) =>
                            prev.map((row, idx) => {
                              if (idx !== i) return row;

                              const unitPrice = Number(row.pricePerUnit || 0);
                              const qty = Number(row.quantitySold || 0);

                              let updated = { ...row };
                              updated.totalAmount = newLineTotal;

                              if (unitPrice > 0 && qty > 0) {
                                const rawMax = unitPrice * qty;

                                // Prevent invalid high values (cannot exceed actual price)
                                const cappedLineTotal = Math.min(
                                  newLineTotal,
                                  rawMax
                                );

                                // discount = (1 - (lineTotal / max)) × 100
                                let discount =
                                  (1 - cappedLineTotal / rawMax) * 100;

                                // ✔ Never negative
                                if (discount < 0) discount = 0;

                                // ✔ Never above 100 (extreme case)
                                if (discount > 100) discount = 100;

                                updated.discount = Number(discount.toFixed(2));
                                updated.totalAmount = cappedLineTotal;
                              }

                              return updated;
                            })
                          );
                        }}
                      />
                    </td>

                    {/* Actions */}
                    <td className="p-2 text-center">
                      <button
                        onClick={() => removeProduct(i)}
                        className="text-red-600 hover:text-red-800 text-sm"
                        title="Remove"
                      >
                        <BiX />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* DOCTOR + PAYMENT */}
      {/* BILLING DATE + DOCTOR + PAYMENT */}
      <div className="grid md:grid-cols-3 gap-3 mb-6">
        <input
          type="date"
          className="border rounded p-2"
          value={billingDate}
          onChange={(e) => setBillingDate(e.target.value)}
        />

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

      {/* GRAND TOTAL */}
      {/* GRAND TOTAL (Editable) */}
      <div className="flex justify-between items-center mb-4">
        <div />
        <div className="text-right">
          <div className="text-sm text-gray-600 flex items-center gap-2">
            Total
            {overrideTotal !== "" && (
              <span
                className="text-blue-600 text-xs cursor-pointer"
                onClick={() => setOverrideTotal("")}
              >
                reset
              </span>
            )}
          </div>
          <div className="relative">
            <input
              type="number"
              className="border rounded p-2 text-right text-xl font-bold w-40"
              value={
                overrideTotal !== ""
                  ? overrideTotal
                  : computeGrandTotal().toFixed(2)
              }
              onChange={(e) => {
                const val = e.target.value;
                setOverrideTotal(val);
              }}
              disabled
            />
            <span className="absolute top-2 left-2 text-lg">₹</span>
          </div>

          {/* LIVE PROFIT DISPLAY */}
          <div
            className={`mt-1 font-semibold text-sm ${
              totalProfit > 0
                ? "text-green-600"
                : totalProfit < 0
                ? "text-red-600 font-bold"
                : "text-gray-600"
            }`}
          >
            Profit: ₹ {totalProfit.toFixed(2)}
          </div>
        </div>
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
