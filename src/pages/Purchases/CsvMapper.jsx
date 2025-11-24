import { useState } from "react";
import axios from "../../api/axiosInstance";
import { BiUpload } from "react-icons/bi";

// now include extra fields like manufacturerName, pack, scheme, cgst, sgst, discount
const REQUIRED_ITEM_FIELDS = [
  "name",
  "hsnCode",
  "manufacturerName",
  "batchNo",
  "pack",
  "expiryDate",
  "rate", // cost price
  "retailPrice", // MRP
  "discountPercent",
  "scheme",
  "cgstPercent",
  "sgstPercent",
  "qnty",
];

export default function CsvMapper({ onComplete }) {
  const [headers, setHeaders] = useState([]);
  const [map, setMap] = useState({});
  const [file, setFile] = useState(null);

  // bill-level metadata
  const [bill, setBill] = useState({
    supplierName: "",
    invoiceNumber: "",
    purchasedDate: new Date().toISOString().split("T")[0],
    paymentStatus: "PENDING",
  });

  async function onFilePick(e) {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    const form = new FormData();
    form.append("file", f);
    const { data } = await axios.post("/api/csv-import/map", form, {
      withCredentials: true,
    });
    setHeaders(data.headers);
    setMap({});
  }

  async function importMapped() {
    if (Object.keys(map).length < REQUIRED_ITEM_FIELDS.length)
      return alert("Please map all required item fields");
    if (!bill.supplierName || !bill.invoiceNumber)
      return alert("Enter supplier and invoice details");

    const text = await file.text();
    const [head, ...lines] = text.trim().split("\n");
    const headers = head.split(",").map((h) => h.trim());
    const rows = lines.map((l) => {
      const vals = l.split(",");
      const obj = {};
      headers.forEach((h, i) => (obj[h] = vals[i]?.trim() || ""));
      return obj;
    });

    const items = rows.map((raw) => {
      const item = {};
      for (const [fixedField, csvCol] of Object.entries(map)) {
        item[fixedField] = raw[csvCol] || "";
      }
      // numeric coercions
      item.rate = Number(item.rate) || 0;
      item.retailPrice = Number(item.retailPrice) || 0;
      item.qnty = Number(item.qnty) || 0;
      item.discountPercent = Number(item.discountPercent) || 0;
      item.cgstPercent = Number(item.cgstPercent) || 0;
      item.sgstPercent = Number(item.sgstPercent) || 0;
      item.amount = item.rate * item.qnty;
      return item;
    });

    const payload = {
      ...bill,
      items,
    };

    const res = await axios.post("/api/purchase-bills/add", payload, {
      withCredentials: true,
    });
    onComplete(res.data);
    setHeaders([]);
  }

  if (!headers.length)
    return (
      <label className="px-4 py-2 rounded-lg cursor-pointer">
        <input
          type="file"
          accept=".csv"
          onChange={onFilePick}
          className="hidden"
        />
        <span className="flex p-2 rounded-md items-center gap-2 text-white bg-brand-500">
          <BiUpload /> Upload CSV
        </span>
      </label>
    );

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
      <div className="bg-white rounded p-6 w-full max-w-3xl min-w-[600px] overflow-y-auto max-h-[90vh]">
        <h3 className="text-lg font-semibold mb-4">Map CSV → Purchase Bill</h3>

        {/* Bill metadata */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <input
            className="border rounded p-2"
            placeholder="Supplier Name"
            value={bill.supplierName}
            onChange={(e) => setBill({ ...bill, supplierName: e.target.value })}
          />
          <input
            className="border rounded p-2"
            placeholder="Invoice Number"
            value={bill.invoiceNumber}
            onChange={(e) =>
              setBill({ ...bill, invoiceNumber: e.target.value })
            }
          />
          <input
            type="date"
            className="border rounded p-2"
            value={bill.purchasedDate}
            onChange={(e) =>
              setBill({ ...bill, purchasedDate: e.target.value })
            }
          />
          <select
            className="border rounded p-2"
            value={bill.paymentStatus}
            onChange={(e) =>
              setBill({ ...bill, paymentStatus: e.target.value })
            }
          >
            <option value="PENDING">PENDING</option>
            <option value="PAID">PAID</option>
          </select>
        </div>

        {/* Item mapping */}
        {REQUIRED_ITEM_FIELDS.map((f) => (
          <div key={f} className="flex items-center justify-between mb-3">
            <label className="capitalize">{f}</label>
            <select
              className="border rounded px-2 py-1"
              value={map[f] || ""}
              onChange={(e) => setMap((m) => ({ ...m, [f]: e.target.value }))}
            >
              <option value="">-- choose --</option>
              {headers.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </div>
        ))}

        <div className="flex justify-end gap-2 mt-4">
          <button
            onClick={() => setHeaders([])}
            className="px-4 py-2 rounded bg-gray-200 hover:bg-gray-300"
          >
            Cancel
          </button>
          <button
            onClick={importMapped}
            disabled={Object.keys(map).length < REQUIRED_ITEM_FIELDS.length}
            className="px-4 py-2 rounded bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50"
          >
            Import
          </button>
        </div>
      </div>
    </div>
  );
}
