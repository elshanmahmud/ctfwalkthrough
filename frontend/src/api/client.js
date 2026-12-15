const API_BASE = (import.meta.env.VITE_API_BASE || "/api").replace(/\/$/, "");

export function getToken() {
  return localStorage.getItem("ctf_token");
}

export function setToken(token) {
  if (token) {
    localStorage.setItem("ctf_token", token);
  } else {
    localStorage.removeItem("ctf_token");
  }
}

export async function apiRequest(
  path,
  { method = "GET", body, auth = false } = {},
) {
  const headers = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (auth) {
    const token = getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) {
    return null;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof data.detail === "string"
        ? data.detail
        : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data;
}

export async function uploadImage(file) {
  const headers = { "Content-Type": file.type };
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE}/uploads`, {
    method: "POST",
    headers,
    body: file,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof data.detail === "string"
        ? data.detail
        : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return { ...data, url: `${API_BASE}${data.url}` };
}
