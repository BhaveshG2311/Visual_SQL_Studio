const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export async function api(path, body) {
  let response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Cannot reach the server. Make sure the Visual SQL Studio server is running, then try again.');
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`The server returned an invalid response (${response.status}). Check the server terminal for details.`);
  }

  if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`);
  return data;
}
