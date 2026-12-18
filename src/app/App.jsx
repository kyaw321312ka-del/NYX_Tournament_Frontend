import {
  BrowserRouter as Router,
  Navigate,
  useLocation,
} from "react-router-dom";
import PublicTopbar from "../layouts/PublicTopbar";
import PublicFooter from "../layouts/PublicFooter";
import AppRoutes from "./routes";
import AppProviders from "./providers/AppProviders";
import { useAuth } from "../features/auth/hooks/useAuth";

// Public pages, including authentication, share the public header and footer.
function Layout() {
  const location = useLocation();
  const { session } = useAuth();
  const isAdminRoute = location.pathname.startsWith("/admin");
  const isAdmin = session?.user?.role?.toLowerCase() === "admin";
  const isPublicPlayerRoute =
    location.pathname === "/" ||
    /^\/(tournaments|matches|leaderboard|notifications|tournament-details|enroll|profile)(\/|$)/.test(
      location.pathname,
    );

  if (isAdmin && isPublicPlayerRoute) {
    return (
      <Navigate
        to={
          location.pathname === "/notifications"
            ? "/admin/notifications"
            : "/admin/tournament"
        }
        replace
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 flex justify-center">
      <div
        className={`w-full bg-[#f8f9fa] min-h-screen flex flex-col shadow-2xl relative ${
          isAdminRoute ? "" : "nyx-public"
        }`}
      >
        {!isAdminRoute && <PublicTopbar />}
        <main
          className={`flex-1 ${isAdminRoute ? "p-0" : "p-3 md:p-4"}`}
        >
          {isAdminRoute ? (
            <AppRoutes />
          ) : (
            <div className="nyx-route-stage" key={location.pathname}>
              <AppRoutes />
            </div>
          )}
        </main>
        {!isAdminRoute && <PublicFooter />}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProviders>
      <Router>
        <Layout />
      </Router>
    </AppProviders>
  );
}
