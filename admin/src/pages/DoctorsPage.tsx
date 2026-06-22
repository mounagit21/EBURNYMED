import { useState, useEffect } from "react";
import { adminApi } from "../services/api";

interface Doctor {
  id: number;
  name: string;
  email: string;
  role: string;
  status: string;
  isFrozen: boolean;
  phone?: string;
  speciality?: string;
  verified: boolean;
  createdAt: string;
  licenseNumber?: string;
  cniRectoUrl?: string;
  cniVersoUrl?: string;
  selfieUrl?: string;
  rejectionReason?: string;
}

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [rejectModal, setRejectModal] = useState<{ id: number; name: string } | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    loadDoctors();
  }, [statusFilter]);

  const loadDoctors = async () => {
    try {
      setLoading(true);
      const params: any = { role: "medecin", limit: "100" };
      if (statusFilter) params.status = statusFilter;
      const data = await adminApi.getUsers(params);
      setDoctors(data.users || []);
    } catch (err) {
      console.error("Error loading doctors:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id: number) => {
    if (!window.confirm("Approuver ce médecin ?")) return;
    setActionLoading(true);
    try {
      await adminApi.approveDoctor(id);
      setSelectedDoctor(null);
      loadDoctors();
    } catch (err: any) {
      alert(err.response?.data?.error || "Erreur");
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!rejectModal || !rejectReason.trim()) return;
    setActionLoading(true);
    try {
      await adminApi.rejectDoctor(rejectModal.id, rejectReason);
      setRejectModal(null);
      setRejectReason("");
      setSelectedDoctor(null);
      loadDoctors();
    } catch (err: any) {
      alert(err.response?.data?.error || "Erreur");
    } finally {
      setActionLoading(false);
    }
  };

  const handleFreeze = async (id: number) => {
    if (!window.confirm("Geler ce compte ? Le médecin ne pourra plus se connecter.")) return;
    setActionLoading(true);
    try {
      await adminApi.freezeUser(id);
      loadDoctors();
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
      loadDoctors();
    } catch (err: any) {
      alert(err.response?.data?.error || "Erreur");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Supprimer définitivement ce compte ? (soft delete)")) return;
    setActionLoading(true);
    try {
      await adminApi.deleteUser(id);
      setSelectedDoctor(null);
      loadDoctors();
    } catch (err: any) {
      alert(err.response?.data?.error || "Erreur");
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status: string, isFrozen: boolean) => {
    if (isFrozen) return <span className="badge badge-frozen">❄️ Gelé</span>;
    switch (status) {
      case "approved":
        return <span className="badge badge-approved">✓ Approuvé</span>;
      case "pending":
        return <span className="badge badge-pending">⏳ En attente</span>;
      case "rejected":
        return <span className="badge badge-rejected">✕ Rejeté</span>;
      default:
        return <span className="badge badge-incomplete">○ Incomplet</span>;
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Gestion des médecins</h1>
          <p className="page-subtitle">
            {doctors.length} médecin{doctors.length > 1 ? "s" : ""}
          </p>
        </div>
      </div>

      {/* Filtres */}
      <div className="filters-bar">
        <select
          className="filter-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">Tous les statuts</option>
          <option value="pending">En attente</option>
          <option value="approved">Approuvés</option>
          <option value="rejected">Rejetés</option>
          <option value="incomplete">Incomplets</option>
        </select>
      </div>

      {loading ? (
        <div style={{ display: "flex", justifyContent: "center", padding: "60px 0" }}>
          <div className="loading-spinner" />
        </div>
      ) : doctors.length === 0 ? (
        <div className="card">
          <div className="card-body">
            <div className="empty-state">
              <div className="empty-state-icon">👨‍⚕️</div>
              <div className="empty-state-text">Aucun médecin trouvé</div>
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
                  <th>Spécialité</th>
                  <th>N° Ordre</th>
                  <th>Statut</th>
                  <th>Inscription</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {doctors.map((doc) => (
                  <tr key={doc.id}>
                    <td style={{ fontWeight: 600 }}>{doc.name}</td>
                    <td>{doc.email}</td>
                    <td>{doc.speciality || "—"}</td>
                    <td>{doc.licenseNumber || "—"}</td>
                    <td>{getStatusBadge(doc.status, doc.isFrozen)}</td>
                    <td>{new Date(doc.createdAt).toLocaleDateString("fr-FR")}</td>
                    <td>
                      <button
                        className="btn btn-sm btn-outline"
                        onClick={() => setSelectedDoctor(doc)}
                      >
                        Détails
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile card view */}
          {doctors.map((doc) => (
            <div className="mobile-card" key={doc.id}>
              <div className="mobile-card-row">
                <span className="mobile-card-label">Nom</span>
                <span className="mobile-card-value">{doc.name}</span>
              </div>
              <div className="mobile-card-row">
                <span className="mobile-card-label">Email</span>
                <span className="mobile-card-value">{doc.email}</span>
              </div>
              <div className="mobile-card-row">
                <span className="mobile-card-label">Spécialité</span>
                <span className="mobile-card-value">{doc.speciality || "—"}</span>
              </div>
              <div className="mobile-card-row">
                <span className="mobile-card-label">Statut</span>
                <span className="mobile-card-value">{getStatusBadge(doc.status, doc.isFrozen)}</span>
              </div>
              <div className="mobile-card-actions">
                <button
                  className="btn btn-sm btn-outline"
                  style={{ flex: 1 }}
                  onClick={() => setSelectedDoctor(doc)}
                >
                  Détails
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal détails médecin */}
      {selectedDoctor && (
        <div className="modal-overlay" onClick={() => setSelectedDoctor(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{selectedDoctor.name}</h3>
              <button className="modal-close" onClick={() => setSelectedDoctor(null)}>
                ✕
              </button>
            </div>
            <div className="modal-body">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "16px" }}>
                <div>
                  <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>Email</div>
                  <div style={{ fontWeight: 600 }}>{selectedDoctor.email}</div>
                </div>
                <div>
                  <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>Téléphone</div>
                  <div style={{ fontWeight: 600 }}>{selectedDoctor.phone || "—"}</div>
                </div>
                <div>
                  <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>Spécialité</div>
                  <div style={{ fontWeight: 600 }}>{selectedDoctor.speciality || "—"}</div>
                </div>
                <div>
                  <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>N° Ordre</div>
                  <div style={{ fontWeight: 600 }}>{selectedDoctor.licenseNumber || "—"}</div>
                </div>
                <div>
                  <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>Statut</div>
                  <div>{getStatusBadge(selectedDoctor.status, selectedDoctor.isFrozen)}</div>
                </div>
                <div>
                  <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>Inscription</div>
                  <div style={{ fontWeight: 600 }}>
                    {new Date(selectedDoctor.createdAt).toLocaleDateString("fr-FR")}
                  </div>
                </div>
              </div>

              {selectedDoctor.rejectionReason && (
                <div style={{ background: "#fef2f2", padding: "12px", borderRadius: "10px", marginBottom: "16px" }}>
                  <div style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "4px" }}>
                    Motif du rejet
                  </div>
                  <div style={{ color: "var(--danger)", fontWeight: 500 }}>
                    {selectedDoctor.rejectionReason}
                  </div>
                </div>
              )}

              {/* Documents */}
              <div style={{ marginTop: "16px" }}>
                <h4 style={{ fontSize: "14px", fontWeight: 600, marginBottom: "8px" }}>
                  Documents soumis
                </h4>
                {(selectedDoctor.cniRectoUrl || selectedDoctor.cniVersoUrl || selectedDoctor.selfieUrl) ? (
                  <div className="documents-grid">
                    {selectedDoctor.cniRectoUrl && (
                      <div className="document-card">
                        <img src={selectedDoctor.cniRectoUrl} alt="CNI Recto" />
                        <div className="document-card-label">CNI Recto</div>
                      </div>
                    )}
                    {selectedDoctor.cniVersoUrl && (
                      <div className="document-card">
                        <img src={selectedDoctor.cniVersoUrl} alt="CNI Verso" />
                        <div className="document-card-label">CNI Verso</div>
                      </div>
                    )}
                    {selectedDoctor.selfieUrl && (
                      <div className="document-card">
                        <img src={selectedDoctor.selfieUrl} alt="Selfie" />
                        <div className="document-card-label">Selfie</div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div style={{ color: "var(--text-muted)", fontSize: "14px" }}>
                    Aucun document soumis
                  </div>
                )}
              </div>
            </div>
            <div className="modal-footer">
              {selectedDoctor.isFrozen ? (
                <button
                  className="btn btn-warning"
                  onClick={() => handleUnfreeze(selectedDoctor.id)}
                  disabled={actionLoading}
                >
                  Dégeler
                </button>
              ) : (
                <button
                  className="btn btn-warning"
                  onClick={() => handleFreeze(selectedDoctor.id)}
                  disabled={actionLoading}
                >
                  Geler
                </button>
              )}

              {selectedDoctor.status === "pending" && (
                <>
                  <button
                    className="btn btn-vert"
                    onClick={() => handleApprove(selectedDoctor.id)}
                    disabled={actionLoading}
                  >
                    Approuver
                  </button>
                  <button
                    className="btn btn-danger"
                    onClick={() =>
                      setRejectModal({ id: selectedDoctor.id, name: selectedDoctor.name })
                    }
                    disabled={actionLoading}
                  >
                    Rejeter
                  </button>
                </>
              )}

              <button
                className="btn btn-danger"
                onClick={() => handleDelete(selectedDoctor.id)}
                disabled={actionLoading}
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de rejet */}
      {rejectModal && (
        <div className="modal-overlay" onClick={() => setRejectModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Rejeter {rejectModal.name}</h3>
              <button className="modal-close" onClick={() => setRejectModal(null)}>
                ✕
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">
                  Motif du rejet <span style={{ color: "var(--danger)" }}>*</span>
                </label>
                <textarea
                  className="form-textarea"
                  placeholder="Expliquez pourquoi les documents sont refusés..."
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  autoFocus
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setRejectModal(null)}>
                Annuler
              </button>
              <button
                className="btn btn-danger"
                onClick={handleReject}
                disabled={actionLoading || !rejectReason.trim()}
              >
                {actionLoading ? "Traitement..." : "Confirmer le rejet"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
