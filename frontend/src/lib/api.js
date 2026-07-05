import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

const api = axios.create({ baseURL: API, timeout: 20000 });

export const evaluateExpr = (expression, angle_mode = "rad") =>
  api.post("/calc/evaluate", { expression, angle_mode }).then((r) => r.data);

export const algebra = (payload) =>
  api.post("/calc/algebra", payload).then((r) => r.data);

export const graph = (payload) =>
  api.post("/calc/graph", payload).then((r) => r.data);

export const stats = (numbers) =>
  api.post("/calc/stats", { numbers }).then((r) => r.data);

export const baseConvert = (value, from_base, to_base) =>
  api.post("/calc/base", { value, from_base, to_base }).then((r) => r.data);

export const numberTheory = (payload) =>
  api.post("/calc/number-theory", payload).then((r) => r.data);

export const pushHistory = (item) => api.post("/history", item).then((r) => r.data);
export const fetchHistory = (session_id) =>
  api.get(`/history/${session_id}`).then((r) => r.data);
export const updateHistory = (id, patch) =>
  api.patch(`/history/${id}`, patch).then((r) => r.data);
export const deleteHistory = (id) => api.delete(`/history/${id}`).then((r) => r.data);
export const clearHistory = (session_id) =>
  api.delete(`/history/session/${session_id}`).then((r) => r.data);

export const fetchRates = (base = "USD") =>
  api.get(`/currency/rates?base=${base}`).then((r) => r.data);

export default api;
