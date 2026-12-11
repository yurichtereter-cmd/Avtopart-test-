const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const details = Array.isArray(payload.details)
      ? payload.details.map((d) => d.message).join(', ')
      : '';
    throw new Error(details || payload.message || `So'rov xatosi (${response.status})`);
  }

  return payload;
}

export const api = {
  baseUrl: API_BASE_URL,
  getHealth: () => request('/api/health'),
  getCars: () => request('/api/cars'),
  createCar: (car) =>
    request('/api/cars', {
      method: 'POST',
      body: JSON.stringify(car),
    }),
  updateCarPrice: (id, daily_price) =>
    request(`/api/cars/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ daily_price }),
    }),
  deleteCar: (id) =>
    request(`/api/cars/${id}`, {
      method: 'DELETE',
    }),
};
