export async function requestApi(path, body) {
  const options = body === undefined ? {} : {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
  };
  const response = await fetch("/api" + path, { ...options, credentials: "same-origin", cache: "no-store" });
  if (response.status === 401 && !path.startsWith("/auth/")) window.dispatchEvent(new Event("session-ended"));
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(result.error || "The dashboard service is unavailable. Try again.");
    error.status = response.status;
    throw error;
  }
  return result;
}
export const fetchMorphedLayout = payload => requestApi("/morph", payload);
export const sendFeedback = payload => requestApi("/feedback", payload);
export const resolveTransaction = (id, payload) => requestApi("/transactions/" + encodeURIComponent(id) + "/resolve", payload);
