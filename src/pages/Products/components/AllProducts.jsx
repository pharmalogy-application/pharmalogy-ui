const AllProducts = ({ products }) => (
  <div className="overflow-x-auto mt-6">
    <table className="w-full border-collapse">
      <thead className="bg-brand-100">
        <tr>
          <th className="p-3 text-left">Image</th>
          <th className="p-3 text-left">Name</th>
          <th className="p-3 text-left">Brand</th>
          <th className="p-3 text-left">Category</th>
          <th className="p-3 text-left">Price</th>
          <th className="p-3 text-left">Stock</th>
        </tr>
      </thead>
      <tbody>
        {products.map((p) => (
          <tr key={p._id} className="border-b hover:bg-gray-50">
            <td className="p-3">
              {p.image?.url ? (
                <img
                  src={p.image.url}
                  alt={p.name}
                  className="w-12 h-12 rounded-lg object-cover"
                />
              ) : (
                <div className="w-12 h-12 rounded-lg bg-brand-200 flex items-center justify-center font-bold text-brand-700">
                  {p.name.charAt(0)}
                </div>
              )}
            </td>
            <td className="p-3">{p.name}</td>
            <td className="p-3">{p.brand}</td>
            <td className="p-3">{p.category}</td>
            <td className="p-3">₹{p.price}</td>
            <td className="p-3">{p.stock}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export default AllProducts;
