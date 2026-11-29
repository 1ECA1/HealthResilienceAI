
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api";

async function postCsv(path, formData) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    body: formData,
  });

  const contentType = response.headers.get("content-type") || "";
  const result = contentType.includes("application/json")
    ? await response.json()
    : { error: await response.text() };

  if (!response.ok) {
    throw new Error(
      result.error || result.message || `Request failed (${response.status})`
    );
  }

  return result;
}

export async function previewDataset(file, datasetType) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("dataset_type", datasetType);

  return postCsv("/data-imports/preview/", formData);
}

export async function importDataset(file, datasetType, mode) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("dataset_type", datasetType);
  formData.append("mode", mode);

  return postCsv("/data-imports/import/", formData);
}
