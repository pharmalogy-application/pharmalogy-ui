import axios from "axios";
import { useState } from "react";
import { UploadButton } from "../../../lib/utils/uploadthing";

const AddProductForm = ({ onClose, onProductAdded }) => {
  const API_BASE = "/api";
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        costPrice: Number(form.costPrice),
        discountPercentage: Number(form.discountPercentage),
        gstPercentage: Number(form.gstPercentage),
        stock: Number(form.stock),
        subUnits: form.cutSelling ? Number(form.subUnits) : 0,
        pricePerUnit: form.cutSelling ? Number(form.pricePerUnit) : 0,

        /*  >>>  image sent exactly as the schema expects  <<<  */
        image: image
          ? {
              url: image.url,
              key: image.key,
              name: image.name,
              size: image.size,
              type: image.type,
            }
          : null,
      };

      const { data } = await axios.post(`${API_BASE}/products/add`, payload, {
        withCredentials: true,
      });
      onProductAdded(data.product);
      onClose();
    } catch (err) {
      console.error(err);
      alert("Could not add product");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center backdrop-blur-[1.5px] z-50">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-lg p-6">
        <h2 className="text-xl font-semibold text-brand-700 mb-4">
          Add New Product
        </h2>
        <form className="space-y-4" onSubmit={handleSubmit}>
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
            onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
          />
          <textarea
            placeholder="Description"
            className="w-full border rounded-lg p-2"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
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

          {/* ----  IMAGE  ---- */}
          {/* ----  IMAGE  ---- */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Product image
            </label>
            <UploadButton
              endpoint="media"
              onClientUploadComplete={(res) => {
                // res[0] already has {url,key,name,size,type}
                setImage(res[0]);
              }}
              onUploadError={() => alert("Upload failed")}
            />
            {image && (
              <p className="text-xs text-green-600 mt-1">✅ {image.name}</p>
            )}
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
