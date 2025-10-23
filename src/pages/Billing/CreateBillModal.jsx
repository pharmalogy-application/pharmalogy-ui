import { useState, useEffect } from "react";
import axios from "axios";
import { BiSearch, BiX, BiLoaderAlt } from "react-icons/bi";

const API_BASE = "/api";

const CreateBillModal = ({ onClose, onBillCreated }) => {
  const [customer, setCustomer] = useState({ name: "", mobile: "", email: "" });
  const [isExistingCustomer, setIsExistingCustomer] = useState(false);
  const [prescribingDoctor, setPrescribingDoctor] = useState("");
  const [paymentMode, setPaymentMode] = useState("Cash");

  // Search states
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerResults, setCustomerResults] = useState([]);
  const [loadingCustomerSearch, setLoadingCustomerSearch] = useState(false);

  const [productSearch, setProductSearch] = useState("");
  const [productResults, setProductResults] = useState({
    stock: [],
    master: [],
  });
  const [loadingProductSearch, setLoadingProductSearch] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [products, setProducts] = useState([]);
  const [creating, setCreating] = useState(false);

  /* ---------------- CUSTOMER SEARCH ---------------- */
  useEffect(() => {
    if (customerSearch.length < 2) {
      setCustomerResults([]);
      return;
    }

    const timeout = setTimeout(async () => {
      try {
        setLoadingCustomerSearch(true);
        const { data } = await axios.get(
          `${API_BASE}/customers?name=${encodeURIComponent(customerSearch)}`,
          { withCredentials: true }
        );
        setCustomerResults(data.customers || []);
      } catch (err) {
        console.error("Customer search failed:", err);
      } finally {
        setLoadingCustomerSearch(false);
      }
    }, 400);

    return () => clearTimeout(timeout);
  }, [customerSearch]);

  const handleSelectCustomer = (c) => {
    setCustomer({ name: c.name, mobile: c.mobile, email: c.email });
    setIsExistingCustomer(true);
    setCustomerResults([]);
    setCustomerSearch(c.name);
  };

  /* ---------------- PRODUCT SEARCH ---------------- */
  useEffect(() => {
    if (productSearch.length < 3) {
      setProductResults({ stock: [], master: [] });
      return;
    }

    const timeout = setTimeout(async () => {
      try {
        setLoadingProductSearch(true);
        const [stockRes, masterRes] = await Promise.all([
          axios.get(`${API_BASE}/products?name=${productSearch}`, {
            withCredentials: true,
          }),
          axios.get(
            `${API_BASE}/products/masterProducts?name=${productSearch}&page=1&limit=10`,
            { withCredentials: true }
          ),
        ]);
        setProductResults({
          stock: stockRes.data?.data || stockRes.data?.products || [],
          master: masterRes.data?.data || [],
        });
      } catch (err) {
        console.error("Product search failed:", err);
      } finally {
        setLoadingProductSearch(false);
      }
    }, 500);

    return () => clearTimeout(timeout);
  }, [productSearch]);

  const handleSelectProduct = (product, type) => {
    setSelectedProduct({
      ...product,
      type,
      quantitySold: 1,
      discount: 0,
      gst: product.gstPercentage || 0,
      price: product.price || parseFloat(product["price(₹)"]) || 0,
      totalAmount: product.price || 0,
      batchNumber: product.batchNumber || "",
      expiryDate: product.expiryDate
        ? new Date(product.expiryDate).toISOString().split("T")[0]
        : "",
      scheme: "",
      packing: product.pack_size_label || "",
    });
    setProductSearch("");
    setProductResults({ stock: [], master: [] });
  };

  /* ---------------- ADD PRODUCT ---------------- */
  const handleAddProduct = () => {
    if (!selectedProduct?.name) return alert("Enter product name");

    const totalAmount =
      (selectedProduct.price || 0) *
      (selectedProduct.quantitySold || 1) *
      (1 - (selectedProduct.discount || 0) / 100);

    setProducts((prev) => [
      ...prev,
      { ...selectedProduct, totalAmount: Number(totalAmount.toFixed(2)) },
    ]);
    setSelectedProduct(null);
  };

  /* ---------------- CREATE BILL ---------------- */
  const handleCreateBill = async () => {
    if (!customer.name) return alert("Please select or enter customer details");
    if (products.length === 0) return alert("Add at least one product");

    setCreating(true);
    try {
      const totalAmount = products.reduce(
        (acc, p) => acc + (p.totalAmount || 0),
        0
      );
      const payload = {
        customer,
        products: products.map((p) => {
          if (p.type === "stock") {
            return { productId: p._id, quantitySold: p.quantitySold };
          } else {
            // master or custom
            const idPrefix = p.type === "master" ? "MASTER" : "TEMP";
            return {
              productId: `${idPrefix}-${p.name}`,
              name: p.name,
              scheme: p.scheme,
              packing: p.packing,
              batchNumber: p.batchNumber,
              expiryDate: p.expiryDate,
              price: p.price,
              quantitySold: p.quantitySold,
              discount: p.discount,
              gst: p.gst,
              totalAmount: p.totalAmount,
            };
          }
        }),
        totalAmount,
        paymentMode,
        prescribingDoctor,
      };

      const { data } = await axios.post(`${API_BASE}/bills/generate`, payload, {
        withCredentials: true,
      });
      onBillCreated?.(data);
      onClose();
    } catch (err) {
      console.error("Failed to create bill:", err);
      alert("Failed to create bill. Please check inputs.");
    } finally {
      setCreating(false);
    }
  };

  /* ---------------- UI ---------------- */
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[100]">
      <div className="bg-white w-[95%] md:w-[75%] max-h-[90vh] overflow-y-auto rounded-lg shadow-xl p-5 relative">
        {/* Header */}
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold text-brand-700">
            Create New Bill
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 transition"
          >
            <BiX size={24} />
          </button>
        </div>

        {/* CUSTOMER SECTION */}
        <div className="mb-5">
          <label className="block font-medium mb-1">Customer</label>
          <div className="relative">
            <div className="flex items-center border rounded p-2">
              <BiSearch className="text-gray-500 mr-2" />
              <input
                type="text"
                placeholder="Search or add customer..."
                className="flex-1 outline-none"
                value={customerSearch}
                onChange={(e) => {
                  setCustomerSearch(e.target.value);
                  setIsExistingCustomer(false);
                }}
              />
            </div>

            {(customerResults.length > 0 || !isExistingCustomer) &&
              customerSearch && (
                <div className="absolute bg-white border rounded shadow-lg w-full max-h-56 overflow-y-auto z-20 mt-1">
                  {loadingCustomerSearch ? (
                    <div className="p-2 text-sm text-gray-500 text-center">
                      Searching...
                    </div>
                  ) : (
                    <>
                      {customerResults.map((c) => (
                        <div
                          key={c._id}
                          onClick={() => handleSelectCustomer(c)}
                          className="p-2 text-sm hover:bg-gray-100 cursor-pointer flex justify-between"
                        >
                          <span>{c.name}</span>
                          <span className="text-gray-500 text-xs">
                            {c.mobile}
                          </span>
                        </div>
                      ))}
                      <div
                        onClick={() => {
                          setCustomer({
                            name: customerSearch,
                            mobile: "",
                            email: "",
                          });
                          setCustomerResults([]);
                          setIsExistingCustomer(false);
                        }}
                        className="p-2 text-blue-600 text-sm hover:bg-gray-100 cursor-pointer"
                      >
                        + New Customer
                      </div>
                    </>
                  )}
                </div>
              )}
          </div>

          {/* Auto-filled or manual customer fields */}
          <div className="grid md:grid-cols-3 gap-3 mt-3">
            <input
              className="border rounded p-2"
              placeholder="Name"
              value={customer.name}
              onChange={(e) =>
                setCustomer({ ...customer, name: e.target.value })
              }
            />
            <input
              className="border rounded p-2"
              placeholder="Mobile"
              value={customer.mobile}
              onChange={(e) =>
                setCustomer({ ...customer, mobile: e.target.value })
              }
            />
            <input
              className="border rounded p-2"
              placeholder="Email"
              value={customer.email}
              onChange={(e) =>
                setCustomer({ ...customer, email: e.target.value })
              }
            />
          </div>
        </div>

        {/* DOCTOR + PAYMENT */}
        <div className="grid md:grid-cols-2 gap-3 mb-5">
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

        {/* PRODUCT SEARCH */}
        <div className="relative mb-5">
          <div className="flex items-center border rounded p-2">
            <BiSearch className="text-gray-500 mr-2" />
            <input
              type="text"
              placeholder="Search product..."
              className="flex-1 outline-none"
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
            />
          </div>

          {(productResults.stock.length > 0 ||
            productResults.master.length > 0) &&
            productSearch && (
              <div className="absolute bg-white border rounded shadow-lg w-full max-h-60 overflow-y-auto z-30 mt-1">
                {loadingProductSearch && (
                  <div className="p-2 text-center text-sm text-gray-500">
                    Searching...
                  </div>
                )}
                {productResults.stock.map((p) => (
                  <div
                    key={p._id}
                    className="p-2 hover:bg-gray-100 cursor-pointer text-sm flex justify-between"
                    onClick={() => handleSelectProduct(p, "stock")}
                  >
                    <span>{p.name}</span>
                    <span className="text-xs text-green-600">
                      In Stock ({p.stock})
                    </span>
                  </div>
                ))}
                {productResults.master.map((p) => (
                  <div
                    key={p._id}
                    className="p-2 hover:bg-gray-100 cursor-pointer text-sm flex justify-between"
                    onClick={() => handleSelectProduct(p, "master")}
                  >
                    <span>{p.name}</span>
                    <span className="text-xs text-red-500">Not in Stock</span>
                  </div>
                ))}
                <div
                  className="p-2 hover:bg-gray-100 cursor-pointer text-blue-600 text-sm"
                  onClick={() =>
                    setSelectedProduct({
                      type: "custom",
                      name: "",
                      price: 0,
                      quantitySold: 1,
                      discount: 0,
                      gst: 0,
                      totalAmount: 0,
                      scheme: "",
                      packing: "",
                      batchNumber: "",
                      expiryDate: "",
                    })
                  }
                >
                  + New Product
                </div>
              </div>
            )}
        </div>

        {/* PRODUCT FORM */}
        {selectedProduct && (
          <div className="border rounded p-3 mb-4 bg-gray-50">
            <div className="grid md:grid-cols-3 gap-2">
              <input
                className="border p-2 rounded"
                placeholder="Product Name"
                value={selectedProduct.name}
                onChange={(e) =>
                  setSelectedProduct({
                    ...selectedProduct,
                    name: e.target.value,
                  })
                }
              />
              <input
                className="border p-2 rounded"
                placeholder="Batch Number"
                value={selectedProduct.batchNumber}
                onChange={(e) =>
                  setSelectedProduct({
                    ...selectedProduct,
                    batchNumber: e.target.value,
                  })
                }
              />
              <input
                type="date"
                className="border p-2 rounded"
                value={selectedProduct.expiryDate}
                onChange={(e) =>
                  setSelectedProduct({
                    ...selectedProduct,
                    expiryDate: e.target.value,
                  })
                }
              />
              <input
                className="border p-2 rounded"
                placeholder="Scheme"
                value={selectedProduct.scheme}
                onChange={(e) =>
                  setSelectedProduct({
                    ...selectedProduct,
                    scheme: e.target.value,
                  })
                }
              />
              <input
                className="border p-2 rounded"
                placeholder="Packing"
                value={selectedProduct.packing}
                onChange={(e) =>
                  setSelectedProduct({
                    ...selectedProduct,
                    packing: e.target.value,
                  })
                }
              />
              <input
                type="number"
                className="border p-2 rounded"
                placeholder="Price"
                value={selectedProduct.price}
                onChange={(e) =>
                  setSelectedProduct({
                    ...selectedProduct,
                    price: parseFloat(e.target.value),
                  })
                }
              />
              <input
                type="number"
                className="border p-2 rounded"
                placeholder="Quantity"
                value={selectedProduct.quantitySold}
                onChange={(e) =>
                  setSelectedProduct({
                    ...selectedProduct,
                    quantitySold: parseInt(e.target.value),
                  })
                }
              />
              <input
                type="number"
                className="border p-2 rounded"
                placeholder="Discount %"
                value={selectedProduct.discount}
                onChange={(e) =>
                  setSelectedProduct({
                    ...selectedProduct,
                    discount: parseFloat(e.target.value),
                  })
                }
              />
              <input
                type="number"
                className="border p-2 rounded"
                placeholder="GST %"
                value={selectedProduct.gst}
                onChange={(e) =>
                  setSelectedProduct({
                    ...selectedProduct,
                    gst: parseFloat(e.target.value),
                  })
                }
              />
            </div>

            <button
              onClick={handleAddProduct}
              className="mt-3 px-4 py-2 bg-brand-600 text-white rounded hover:bg-brand-700 transition"
            >
              Add Product
            </button>
          </div>
        )}

        {/* ADDED PRODUCTS */}
        {products.length > 0 && (
          <table className="w-full border mb-4 text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-2 text-left">Product</th>
                <th className="p-2">Qty</th>
                <th className="p-2">Price</th>
                <th className="p-2">Disc%</th>
                <th className="p-2">GST%</th>
                <th className="p-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p, i) => (
                <tr key={i} className="border-t">
                  <td className="p-2">{p.name}</td>
                  <td className="p-2 text-center">{p.quantitySold}</td>
                  <td className="p-2 text-center">₹{p.price}</td>
                  <td className="p-2 text-center">{p.discount}%</td>
                  <td className="p-2 text-center">{p.gst}%</td>
                  <td className="p-2 text-right font-semibold">
                    ₹{p.totalAmount.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* CREATE BUTTON */}
        <button
          onClick={handleCreateBill}
          disabled={creating || products.length === 0}
          className={`w-full py-2 rounded text-white ${
            creating
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-brand-600 hover:bg-brand-700"
          }`}
        >
          {creating ? (
            <span className="flex justify-center items-center gap-2">
              <BiLoaderAlt className="animate-spin" /> Creating Bill...
            </span>
          ) : (
            "Create Bill"
          )}
        </button>
      </div>
    </div>
  );
};

export default CreateBillModal;
