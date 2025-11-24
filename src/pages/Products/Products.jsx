import axios from "../../api/axiosInstance";
import { useEffect, useState } from "react";
import AddProductForm from "./components/AddProductForm";
import AllProducts from "./components/AllProducts";
import { BiSearch, BiChevronLeft, BiChevronRight } from "react-icons/bi";
import { Loader } from "../../components";

const API_BASE = "/api";

const Products = () => {
  const [products, setProducts] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [searchParams, setSearchParams] = useState({ name: "" });

  // Pagination
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);

  /* ---------------- Fetch Products ---------------- */
  const fetchProducts = async (pageToFetch = 1) => {
    try {
      setLoading(true);
      const { data } = await axios.get(`${API_BASE}/products`, {
        params: {
          name: searchParams.name,
          page: pageToFetch,
          limit,
        },
        withCredentials: true,
      });
      setProducts(data.data || []);
      setPage(data.page);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      console.error("Failed to fetch products:", err);
    } finally {
      setLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    fetchProducts(1);
  }, []);

  // Debounced search
  useEffect(() => {
    const delay = setTimeout(() => {
      fetchProducts(1);
    }, 500);
    return () => clearTimeout(delay);
  }, [searchParams.name]);

  const handleProductAdded = (newProduct) =>
    setProducts((prev) => [newProduct, ...prev]);

  /* ---------------- Pagination Controls ---------------- */
  const goToPage = (p) => {
    if (p >= 1 && p <= totalPages && p !== page) fetchProducts(p);
  };

  const renderPagination = () => {
    if (totalPages <= 1) return null;

    const pagesToShow = [];
    const maxVisible = 5;
    let start = Math.max(1, page - Math.floor(maxVisible / 2));
    let end = Math.min(totalPages, start + maxVisible - 1);
    if (end - start < maxVisible - 1) {
      start = Math.max(1, end - maxVisible + 1);
    }

    for (let i = start; i <= end; i++) {
      pagesToShow.push(i);
    }

    return (
      <div className="flex justify-center items-center mt-6 gap-1">
        <button
          onClick={() => goToPage(page - 1)}
          disabled={page === 1}
          className={`p-2 rounded ${
            page === 1
              ? "text-gray-400 cursor-not-allowed"
              : "text-brand-700 hover:bg-brand-100"
          }`}
        >
          <BiChevronLeft size={20} />
        </button>

        {pagesToShow.map((p) => (
          <button
            key={p}
            onClick={() => goToPage(p)}
            className={`px-3 py-1.5 rounded font-medium transition-all ${
              p === page
                ? "bg-brand-600 text-white"
                : "text-gray-700 hover:bg-brand-100"
            }`}
          >
            {p}
          </button>
        ))}

        <button
          onClick={() => goToPage(page + 1)}
          disabled={page === totalPages}
          className={`p-2 rounded ${
            page === totalPages
              ? "text-gray-400 cursor-not-allowed"
              : "text-brand-700 hover:bg-brand-100"
          }`}
        >
          <BiChevronRight size={20} />
        </button>
      </div>
    );
  };

  return (
    <div>
      {/* Header */}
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

      {/* Loader or Table */}
      {loading ? (
        <div className="flex justify-center items-center h-64">
          <Loader />
        </div>
      ) : (
        <>
          <AllProducts products={products} />
          {renderPagination()}
        </>
      )}

      {/* Add Product Modal */}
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
