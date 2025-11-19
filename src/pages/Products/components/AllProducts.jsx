const AllProducts = ({ products }) => (
  <div className="overflow-x-auto mt-6">
    <table className="w-full border-collapse">
      <thead className="bg-brand-100">
        <tr>
          <th className="p-3 text-left">Name</th>
          <th className="p-3 text-left">Brand</th>
          <th className="p-3 text-left">Expiry</th>
          <th className="p-3 text-left">Rate</th>
          <th className="p-3 text-left">MRP</th>
          <th className="p-3 text-left">Discount %</th>
          <th className="p-3 text-left">Pack</th>
          <th className="p-3 text-left">Stock</th>
          <th className="p-3 text-left">Units</th>
          <th className="p-3 text-left">MRP / Unit</th>
        </tr>
      </thead>
      <tbody>
        {products.map((p) => (
          <tr key={p._id} className="border-b hover:bg-gray-50">
            <td className="p-3">{p.name || "-"}</td>
            <td className="p-3">{p.brand || "-"}</td>
            <td className="p-3">
              {new Date(p.expiryDate).toLocaleDateString() || "-"}
            </td>
            <td className="p-3">₹{p.costPrice || "-"}</td>
            <td className="p-3">₹{p.price || "-"}</td>
            <td className="p-3">{p.discountPercentage || "-"}%</td>
            <td className="p-3">
              {p.pack || "-"} {p.packType ? p.packType : ""}
            </td>
            <td className="p-3">{p.remainingStock || "-"}</td>
            <td className="p-3">{p.totalUnits || "-"}</td>
            <td className="p-3">₹{p.pricePerUnit || "-"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export default AllProducts;
