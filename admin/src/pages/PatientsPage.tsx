import { useState, useEffect } from "react";
import { adminApi } from "../services/api";

interface Patient {
  id: number;
  name: string;
  email: string;
  role: string;
  status: string;
  isFrozen: boolean;
  phone?: string;
  verified: boolean;
  createdAt: string;
  city?: string;
}

export default function PatientsPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    loadPatients();
  }, []);

  const loadPatients = async () => {
    try {
      setLoading(true);
      const data = await adminApi.getUsers({ role: "patient", limit: "100" });
      setPatients(data.users || []);
    } catch (err) {
      console.error("Error loading patients:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleFreeze = async (id: number) => {
    if (!window.confirm("Geler ce compte ? Le patient ne pourra plus se connecter.")) return;
    setActionLoading(true);
    try {
      await adminApi.freezeUser(id);
      loadPatients();
    } catch (err: any) {
      alert(err.response?.data?.error || "Erreur");
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnfreeze = async (id: number) => {
    if (!window.confirm("Dégeler ce compte ?")) return;
    setActionLoading(true);
    try {
      await adminApi.unfreezeUser(id);
      loadPatients();
    } catch (err: any) {
      alert(err.response?.data?.error || "Erreur");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Supprimer ce compte ? (soft delete)")) return;
    setActionLoading(true);
    try {
      await adminApi.deleteUser(id);
      loadPatients();
    } catch (err: any) {
      alert(err.response?.data?.error || "Erreur");
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (isFrozen: boolean) => {
    if (isFrozen) return <span className="badge badge-frozen">❄️ Gelé</span>;
    return <span className="badge badge-approved">✓ Actif</span>;
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Gestion des patients</h1>
          <p className="page-subtitle">
            {patients.length} patient{patients.length > 1 ? "s" : ""}
          </p>
        </div>
      </div>

      {loading ? (
        <div style={{ display: "flex", justifyContent: "center", padding: "60px 0" }}>
          <div className="loading-spinner" />
        </div>
      ) : patients.length === 0 ? (
        <div className="card">
          <div className="card-body">
            <div className="empty-state">
              <div className="empty-state-icon">👤</div>
              <div className="empty-state-text">Aucun patient trouvé</div>
            </div>
          </div>
        </div>
      ) : (
        <div className="card">
          {/* Table view - PC */}
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Nom</th>
                  <th>Email</th>
                  <th>Téléphone</th>
                  <th>Ville</th>
                  <th>Statut</th>
                  <th>Inscription</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {patients.map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 600 }}>{p.name}</td>
                    <td>{p.email}</td>
                    <td>{p.phone || "—"}</td>
                    <td>{p.city || "—"}</td>
                    <td>{getStatusBadge(p.isFrozen)}</td>
                    <td>{new Date(p.createdAt).toLocaleDateString("fr-FR")}</td>
                    <td>
                      <div style={{ display: "flex", gap: "6px" }}>
                        {p.isFrozen ? (
                          <button
                            className="btn btn-sm btn-warning"
                            onClick={() => handleUnfreeze(p.id)}
                            disabled={actionLoading}
                          >
                            Dégeler
                          </button>
                        ) : (
                          <button
                            className="btn btn-sm btn-warning"
                            onClick={() => handleFreeze(p.id)}
                            disabled={actionLoading}
                          >
                            Geler
                          </button>
                        )}
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => handleDelete(p.id)}
                          disabled={actionLoading}
                        >
                          Supprimer
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile card view */}
          {patients.map((p) => (
            <div className="mobile-card" key={p.id}>
              <div className="mobile-card-row">
                <span className="mobile-card-label">Nom</span>
                <span className="mobile-card-value">{p.name}</span>
              </div>
              <div className="mobile-card-row">
                <span className="mobile-card-label">Email</span>
                <span className="mobile-card-value">{p.email}</span>
              </div>
              <div className="mobile-card-row">
                <span className="mobile-card-label">Téléphone</span>
                <span className="mobile-card-value">{p.phone || "—"}</span>
              </div>
              <div className="mobile-card-row">
                <span className="mobile-card-label">Statut</span>
                <span className="mobile-card-value">{getStatusBadge(p.isFrozen)}</span>
              </div>
              <div className="mobile-card-actions">
                {p.isFrozen ? (
                  <button
                    className="btn btn-sm btn-warning"
                    style={{ flex: 1 }}
                    onClick={() => handleUnfreeze(p.id)}
                    disabled={actionLoading}
                  >
                    Dégeler
                  </button>
                ) : (
                  <button
                    className="btn btn-sm btn-warning"
                    style={{ flex: 1 }}
                    onClick={() => handleFreeze(p.id)}
                    disabled={actionLoading}
                  >
                    Geler
                  </button>
                )}
                <button
                  className="btn btn-sm btn-danger"
                  style={{ flex: 1 }}
                  onClick={() => handleDelete(p.id)}
                  disabled={actionLoading}
                >
                  Supprimer
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
