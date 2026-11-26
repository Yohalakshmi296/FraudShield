const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:8000";

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, options);
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.detail || `Request failed (${response.status})`);
  }
  return body;
}

export const api = {
  health: () => request("/api/health"),
  dashboard: () => request("/api/dashboard"),
  metrics: () => request("/api/model-metrics"),
  history: () => request("/api/history"),
  sample: () => request("/api/sample"),
  predict: (payload) => request("/api/predict", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  }),
  bulk: (file) => {
    const form = new FormData();
    form.append("file", file);
    return request("/api/predict/bulk", { method: "POST", body: form });
  }
};
