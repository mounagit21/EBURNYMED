import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { adminApi } from "../services/api";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface Stats {
  totalPatients: number;
  totalDoctors: number;
  pendingDoctors: number;
  frozenAccounts: number;
  registrationsByDate: Record<string, { patients: number; doctors: number }>;
}

interface PendingUser {
  id: number;
  name: string;
  email: string;
  status: string;
  createdAt: string;
  speciality?: string;
  licenseNumber?: string;
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<Stats | null>(null);
  const [pendingUsers, setPendingUsers] = useState<PendingUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsData, usersData] = await Promise.all([
        adminApi.getStats(),
        adminApi.getUsers({ role: "medecin", status: "pending", limit: "5" }),
      ]);
      setStats(statsData);
      setPendingUsers(usersData.users || []);
    } catch (err) {
      console.error("Error loading dashboard data:", err);
    } finally {
      setLoading(false);
    }
  };

  const chartData = stats
    ? Object.entries(stats.registrationsByDate).map(([date, counts]) => ({
        date,
        Patients: counts.patients,
        Médecins: counts.doctors,
      }))
    : [];

  const statCards = [
    {
      label: "Patients",
      value: stats?.totalPatients ?? 0,
      icon: "👤",
      bg: "rgba(16, 185, 129, 0.1)",
    },
    {
      label: "Médecins",
      value: stats?.totalDoctors ?? 0,
      icon: "👨‍⚕️",
      bg: "rgba(225, 29, 72, 0.1)",
    },
    {
      label: "En attente",
      value: stats?.pendingDoctors ?? 0,
      icon: "⏳",
      bg: "rgba(245, 158, 11, 0.1)",
    },
    {
      label: "Comptes gelés",
      value: stats?.frozenAccounts ?? 0,
      icon: "❄️",
      bg: "rgba(2, 132, 199, 0.1)",
    },
  ];

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", padding: "60px 0" }}>
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Vue d'ensemble de la plateforme EburnyMed</p>
        </div>
      </div>

      {/* Statistiques */}
      <div className="stats-grid">
        {statCards.map((card) => (
          <div className="stat-card" key={card.label}>
            <div className="stat-card-header">
              <div className="stat-card-icon" style={{ background: card.bg }}>
                {card.icon}
              </div>
            </div>
            <div className="stat-card-value">{card.value}</div>
            <div className="stat-card-label">{card.label}</div>
          </div>
        ))}
      </div>

      {/* Graphique d'activité */}
      {chartData.length > 0 && (
        <div className="chart-container">
          <h3 className="chart-title">Inscriptions par jour (30 derniers jours)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="Patients" fill="#10B981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Médecins" fill="#E11D48" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Dernières demandes en attente */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Dernières demandes de vérification</h3>
          <button
            className="btn btn-sm btn-rose"
            onClick={() => navigate("/medecins")}
          >
            Voir tout
          </button>
        </div>
        <div className="card-body">
          {pendingUsers.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">✅</div>
              <div className="empty-state-text">Aucune demande en attente</div>
            </div>
          ) : (
            <>
              {/* Table view */}
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Nom</th>
                      <th>Email</th>
                      <th>Spécialité</th>
                      <th>Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingUsers.map((u) => (
                      <tr key={u.id}>
                        <td style={{ fontWeight: 600 }}>{u.name}</td>
                        <td>{u.email}</td>
                        <td>{u.speciality || "—"}</td>
                        <td>{new Date(u.createdAt).toLocaleDateString("fr-FR")}</td>
                        <td>
                          <button
                            className="btn btn-sm btn-vert"
                            onClick={() => navigate("/medecins")}
                          >
                            Voir
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {/* Mobile cards */}
              {pendingUsers.map((u) => (
                <div className="mobile-card" key={u.id}>
                  <div className="mobile-card-row">
                    <span className="mobile-card-label">Nom</span>
                    <span className="mobile-card-value">{u.name}</span>
                  </div>
                  <div className="mobile-card-row">
                    <span className="mobile-card-label">Email</span>
                    <span className="mobile-card-value">{u.email}</span>
                  </div>
                  <div className="mobile-card-row">
                    <span className="mobile-card-label">Date</span>
                    <span className="mobile-card-value">
                      {new Date(u.createdAt).toLocaleDateString("fr-FR")}
                    </span>
                  </div>
                  <div className="mobile-card-actions">
                    <button
                      className="btn btn-sm btn-vert"
                      onClick={() => navigate("/medecins")}
                    >
                      Voir le dossier
                    </button>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
