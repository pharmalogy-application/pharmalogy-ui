// src/pages/Products.jsx
import { useEffect, useState } from "react";
import axios from "axios";
import AllProducts from "./components/AllProducts";
import AddProductForm from "./components/AddProductForm";

const API_BASE = "/api";

const Products = () => {
  const [products, setProducts] = useState([]);
  const [showModal, setShowModal] = useState(false);

  const fetchProducts = async () => {
    try {
      const { data } = await axios.get(`${API_BASE}/products`, {
        withCredentials: true,
      });
      setProducts(data.products);
    } catch (err) {
      console.error("Failed to fetch products:", err);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleProductAdded = (newProduct) =>
    setProducts((prev) => [...prev, newProduct]);

  return (
    <div className="p-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-brand-700">Products</h1>
        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 rounded-lg bg-brand-600 text-white hover:bg-brand-700 shadow"
        >
          + Add Product
        </button>
      </div>

      <AllProducts products={products} />

      {showModal && (
        <AddProductForm
          onClose={() => setShowModal(false)}
          onProductAdded={handleProductAdded}
        />
      )}
    </div>
  );
};

export default Products;
