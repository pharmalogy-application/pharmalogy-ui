// src/lib/utils/uploadthing.jsx
import {
  generateUploadButton,
  generateUploadDropzone,
} from "@uploadthing/react";

const url = "/api/uploadthing";

/* ---------- Button ---------- */
export const UploadButton = generateUploadButton({
  url,
  classNames: {
    button:
      "ut-button bg-brand-600 hover:bg-brand-700 text-white rounded-lg px-4 py-2 text-sm font-medium transition shadow focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2",
    allowedContent: "ut-allowed-content text-gray-500 text-xs mt-1",
  },
});

/* ---------- Drop-zone ---------- */
export const UploadDropzone = generateUploadDropzone({
  url,
  classNames: {
    container:
      "ut-container border-2 border-dashed border-gray-300 rounded-xl p-6 bg-white hover:border-brand-500 transition cursor-pointer",
    label: "ut-label text-brand-700 font-semibold text-sm",
    uploadIcon: "ut-upload-icon w-10 h-10 mx-auto text-brand-600",
    allowedContent: "ut-allowed-content text-gray-500 text-xs mt-2",
  },
});
