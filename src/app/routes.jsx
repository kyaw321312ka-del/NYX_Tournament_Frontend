import {
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";
import Home from "../features/tournaments/pages/HomePage";
import Tournaments from "../features/tournaments/pages/TournamentsPage";
import TournamentDetails from "../features/tournaments/pages/PublicTournamentDetailsPage";
import Matches from "../features/matches/pages/PublicMatchesPage";
import Leaderboard from "../features/rankings/pages/LeaderboardPage";
import Enroll from "../features/registrations/pages/EnrollPage";
import Profile from "../features/players/pages/ProfilePage";
import Register from "../features/auth/pages/RegisterPage";
import RegisterAccount from "../features/auth/pages/RegisterAccountPage";
import RegisterVerify from "../features/auth/pages/RegisterVerifyPage";
import Login from "../features/auth/pages/LoginPage";
import ForgotPassword from "../features/auth/pages/ForgotPassword";
import NotificationsPage from "../features/notifications/pages/NotificationsPage";
import { useAuth } from "../features/auth/hooks/useAuth";
import AdminDashboard from "../layouts/AdminLayout";

function ForgotPasswordRoute() {
  const navigate = useNavigate();
  return <ForgotPassword onBackToLogin={() => navigate("/login")} />;
}

function NotificationsRoute() {
  const { session } = useAuth();
  const location = useLocation();
  if (!session) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  if (session.user?.role?.toLowerCase() === "admin") {
    return <Navigate to="/admin/notifications" replace />;
  }
  return <NotificationsPage />;
}

function PlayerOnlyRoute({ children }) {
  const { session } = useAuth();
  const location = useLocation();
  const role = session?.user?.role?.toLowerCase();

  if (!session) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  if (!["player", "user"].includes(role)) {
    return (
      <Navigate
        to={role === "admin" ? "/admin/tournament" : "/"}
        replace
      />
    );
  }
  return children;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/tournaments" element={<Tournaments />} />
      <Route
        path="/tournament-details/:id"
        element={<TournamentDetails />}
      />
      <Route
        path="/enroll"
        element={
          <PlayerOnlyRoute>
            <Enroll />
          </PlayerOnlyRoute>
        }
      />
      <Route path="/matches" element={<Matches />} />
      <Route path="/leaderboard" element={<Leaderboard />} />
      <Route
        path="/profile"
        element={
          <PlayerOnlyRoute>
            <Profile />
          </PlayerOnlyRoute>
        }
      />
      <Route path="/register" element={<Register />} />
      <Route path="/register/account" element={<RegisterAccount />} />
      <Route path="/register/verify" element={<RegisterVerify />} />
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPasswordRoute />} />
      <Route path="/notifications" element={<NotificationsRoute />} />
      <Route path="/admin/*" element={<AdminDashboard />} />
    </Routes>
  );
}
