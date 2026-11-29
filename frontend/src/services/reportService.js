
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api";

export async function downloadReport(reportType) {
  const response = await fetch(
    `${API_BASE_URL}/reports/${reportType}/`
  );

  if (!response.ok) {
    throw new Error(
      `Unable to generate report. Server returned ${response.status}.`
    );
  }

  return response.blob();
}
