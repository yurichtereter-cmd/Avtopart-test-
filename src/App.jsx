import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from './api/client';
import './App.css';

function App() {
  const [cars, setCars] = useState([]);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const [model, setModel] = useState('');
  const [dailyPrice, setDailyPrice] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));

  const [editingId, setEditingId] = useState(null);
  const [editingPrice, setEditingPrice] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [healthRes, carsRes] = await Promise.all([api.getHealth(), api.getCars()]);
      setHealth(healthRes);
      setCars(carsRes.data || []);
    } catch (err) {
      setHealth({ status: 'error', database: 'disconnected' });
      setError(err.message || "Backend bilan bog'lanib bo'lmadi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    Promise.all([api.getHealth(), api.getCars()])
      .then(([healthRes, carsRes]) => {
        if (!active) return;
        setHealth(healthRes);
        setCars(carsRes.data || []);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setHealth({ status: 'error', database: 'disconnected' });
        setError(err.message || "Backend bilan bog'lanib bo'lmadi.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredCars = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return cars;
    return cars.filter(
      (car) =>
        car.model.toLowerCase().includes(query) ||
        String(car.year).includes(query) ||
        String(car.id).includes(query),
    );
  }, [cars, search]);

  const stats = useMemo(() => {
    const total = cars.length;
    const avgPrice =
      total > 0
        ? cars.reduce((sum, car) => sum + Number(car.daily_price || 0), 0) / total
        : 0;
    const newestYear =
      total > 0 ? Math.max(...cars.map((car) => Number(car.year || 0))) : '—';
    return { total, avgPrice: avgPrice.toFixed(2), newestYear };
  }, [cars]);

  const handleCreateCar = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.createCar({
        model: model.trim(),
        daily_price: Number(dailyPrice),
        year: Number(year),
      });
      setCars((prev) => [...prev, res.data]);
      setModel('');
      setDailyPrice('');
      setYear(String(new Date().getFullYear()));
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (car) => {
    setEditingId(car.id);
    setEditingPrice(String(car.daily_price));
    setError('');
  };

  const handleSavePrice = async (id) => {
    setError('');
    try {
      const res = await api.updateCarPrice(id, Number(editingPrice));
      setCars((prev) => prev.map((car) => (car.id === id ? res.data : car)));
      setEditingId(null);
      setEditingPrice('');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteCar = async (id) => {
    setError('');
    try {
      await api.deleteCar(id);
      setCars((prev) => prev.filter((car) => car.id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  const isConnected = health?.status === 'ok';

  return (
    <div className="page">
      <header className="header">
        <div>
          <span className="eyebrow">Full-Stack PostgreSQL + Express + React</span>
          <h1>Avtopark Boshqaruvi</h1>
          <p className="subtitle">
            API manzili: <code>{api.baseUrl}</code>
          </p>
        </div>

        <div className="header-actions">
          <div className={`status-pill ${isConnected ? 'online' : 'offline'}`}>
            <span className="dot" />
            <span>
              {isConnected
                ? `Baza ulangan (${health.responseTimeMs ?? 0} ms)`
                : 'Backend / Baza ulanmagan'}
            </span>
          </div>
          <button type="button" className="btn btn-secondary" onClick={loadData} disabled={loading}>
            {loading ? 'Yuklanmoqda...' : 'Yangilash'}
          </button>
        </div>
      </header>

      {error && (
        <div className="alert-error" role="alert">
          <strong>Xatolik:</strong> {error}
        </div>
      )}

      <section className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Jami mashinalar</span>
          <strong className="stat-value">{stats.total} ta</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">O‘rtacha kunlik narx</span>
          <strong className="stat-value">${stats.avgPrice}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Eng yangi yil</span>
          <strong className="stat-value">{stats.newestYear}</strong>
        </div>
      </section>

      <main className="main-grid">
        <section className="panel">
          <h2>Yangi mashina qo‘shish</h2>
          <form className="car-form" onSubmit={handleCreateCar}>
            <label>
              Model
              <input
                type="text"
                placeholder="Masalan: Kia K5"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                required
              />
            </label>

            <label>
              Kunlik narx ($)
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="65.00"
                value={dailyPrice}
                onChange={(e) => setDailyPrice(e.target.value)}
                required
              />
            </label>

            <label>
              Ishlab chiqarilgan yil
              <input
                type="number"
                min="1886"
                max="2100"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                required
              />
            </label>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saqlanmoqda...' : '+ Mashina qo‘shish'}
            </button>
          </form>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>Mashinalar ro‘yxati ({filteredCars.length})</h2>
            <input
              type="search"
              className="search-input"
              placeholder="Model yoki yil bo‘yicha qidirish..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {loading ? (
            <p className="empty-state">Ma’lumotlar yuklanmoqda...</p>
          ) : filteredCars.length === 0 ? (
            <p className="empty-state">Mashinalar topilmadi.</p>
          ) : (
            <div className="table-wrap">
              <table className="cars-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Model</th>
                    <th>Yil</th>
                    <th>Kunlik narx</th>
                    <th>Amallar</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCars.map((car) => {
                    const isEditing = editingId === car.id;
                    return (
                      <tr key={car.id}>
                        <td className="mono">#{car.id}</td>
                        <td className="model-cell">{car.model}</td>
                        <td>{car.year}</td>
                        <td>
                          {isEditing ? (
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              className="inline-input"
                              value={editingPrice}
                              onChange={(e) => setEditingPrice(e.target.value)}
                            />
                          ) : (
                            <span className="price-badge">${Number(car.daily_price).toFixed(2)}</span>
                          )}
                        </td>
                        <td>
                          <div className="row-actions">
                            {isEditing ? (
                              <>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-primary"
                                  onClick={() => handleSavePrice(car.id)}
                                >
                                  Saqlash
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-secondary"
                                  onClick={() => setEditingId(null)}
                                >
                                  Bekor
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-secondary"
                                  onClick={() => startEdit(car)}
                                >
                                  Narxni o‘zgartirish
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-danger"
                                  onClick={() => handleDeleteCar(car.id)}
                                >
                                  O‘chirish
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
