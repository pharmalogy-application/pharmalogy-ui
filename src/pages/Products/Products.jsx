import axios from "axios";
import { useEffect, useState } from "react";
import AddProductForm from "./components/AddProductForm";
import AllProducts from "./components/AllProducts";
import { BiSearch } from "react-icons/bi";

const API_BASE = "/api";

const Products = () => {
  const [products, setProducts] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [searchParams, setSearchParams] = useState({
    name: "",
    category: "",
  });

  const fetchProducts = async (name = "") => {
    try {
      const { data } = await axios.get(`${API_BASE}/products?name=${name}`, {
        withCredentials: true,
      });
      setProducts(data.products);
    } catch (err) {
      console.error("Failed to fetch products:", err);
    }
  };

  // 🔎 Debounced search
  useEffect(() => {
    if (searchParams.name.length < 3 && searchParams.name.length !== 0) return;

    const delayDebounce = setTimeout(() => {
      fetchProducts(searchParams.name);
    }, 500); // wait 500ms after typing stops

    return () => clearTimeout(delayDebounce);
  }, [searchParams.name]);

  // Initial load
  useEffect(() => {
    fetchProducts();
  }, []);

  const handleProductAdded = (newProduct) =>
    setProducts((prev) => [...prev, newProduct]);

  return (
    <div>
      <div className="flex justify-between items-center">
        <div>
          <span className="text-2xl font-semibold text-brand-700">
            Products
          </span>
          <div className="flex items-center gap-2 border rounded-lg px-2 py-1 mt-2">
            <input
              type="text"
              placeholder="Search by name..."
              className="rounded-lg p-1 outline-none flex-1"
              value={searchParams.name}
              onChange={(e) =>
                setSearchParams({ ...searchParams, name: e.target.value })
              }
            />
            <BiSearch className="size-5 text-gray-500" />
          </div>
        </div>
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
