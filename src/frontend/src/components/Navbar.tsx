import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown, MapPin, Menu, User, X } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../contexts/AuthContext";

export function Navbar() {
  const { currentUser, isLoggedIn, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    toast.success("Logged out successfully");
    navigate("/");
    setMenuOpen(false);
  };

  return (
    <nav className="sticky top-0 z-50 bg-card border-b border-border shadow-sm">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2" data-ocid="nav.link">
          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
            <MapPin className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="font-display font-bold text-xl text-primary">
            Travel Together
          </span>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-6">
          <Link
            to="/trips"
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            data-ocid="nav.trips.link"
          >
            Find Rides
          </Link>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                data-ocid="nav.explore.dropdown_menu"
              >
                Explore <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              <DropdownMenuItem asChild>
                <Link to="/homestays" data-ocid="nav.homestays.link">
                  🏠 Homestays
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/food-stops" data-ocid="nav.foodstops.link">
                  🍛 Food Stops
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/safety" data-ocid="nav.safety.link">
                  🛡️ Safety Tips
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/community" data-ocid="nav.community.link">
                  🌍 Community
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/project-report" data-ocid="nav.report.link">
                  📄 Project Report
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {isLoggedIn && (
            <>
              <Link
                to="/post-trip"
                className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                data-ocid="nav.post.link"
              >
                Post a Trip
              </Link>
              <Link
                to="/dashboard"
                className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                data-ocid="nav.dashboard.link"
              >
                Dashboard
              </Link>
            </>
          )}
        </div>

        {/* Desktop Actions */}
        <div className="hidden md:flex items-center gap-3">
          {isLoggedIn ? (
            <>
              {currentUser && (
                <Link
                  to={`/profile/${currentUser.principal}`}
                  className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                  data-ocid="nav.profile.link"
                >
                  <User className="w-3.5 h-3.5" />
                  {currentUser.name || currentUser.username}
                </Link>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/dashboard")}
                data-ocid="nav.dashboard.button"
              >
                My Account
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                data-ocid="nav.logout.button"
              >
                Logout
              </Button>
            </>
          ) : (
            <Button
              size="sm"
              onClick={() => navigate("/login")}
              data-ocid="nav.login.button"
            >
              Sign In
            </Button>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          className="md:hidden p-2"
          onClick={() => setMenuOpen(!menuOpen)}
          data-ocid="nav.menu.toggle"
        >
          {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-border bg-card px-4 py-4 flex flex-col gap-3">
          <Link
            to="/trips"
            className="text-sm font-medium"
            onClick={() => setMenuOpen(false)}
            data-ocid="nav.mobile.trips.link"
          >
            Find Rides
          </Link>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mt-1">
            Explore
          </p>
          <Link
            to="/homestays"
            className="text-sm pl-2"
            onClick={() => setMenuOpen(false)}
            data-ocid="nav.mobile.homestays.link"
          >
            🏠 Homestays
          </Link>
          <Link
            to="/food-stops"
            className="text-sm pl-2"
            onClick={() => setMenuOpen(false)}
            data-ocid="nav.mobile.foodstops.link"
          >
            🍛 Food Stops
          </Link>
          <Link
            to="/safety"
            className="text-sm pl-2"
            onClick={() => setMenuOpen(false)}
            data-ocid="nav.mobile.safety.link"
          >
            🛡️ Safety Tips
          </Link>
          <Link
            to="/community"
            className="text-sm pl-2"
            onClick={() => setMenuOpen(false)}
            data-ocid="nav.mobile.community.link"
          >
            🌍 Community
          </Link>
          <Link
            to="/project-report"
            className="text-sm pl-2"
            onClick={() => setMenuOpen(false)}
            data-ocid="nav.mobile.report.link"
          >
            📄 Project Report
          </Link>
          {isLoggedIn && (
            <>
              <Link
                to="/post-trip"
                className="text-sm font-medium"
                onClick={() => setMenuOpen(false)}
                data-ocid="nav.mobile.post.link"
              >
                Post a Trip
              </Link>
              <Link
                to="/dashboard"
                className="text-sm font-medium"
                onClick={() => setMenuOpen(false)}
                data-ocid="nav.mobile.dashboard.link"
              >
                Dashboard
              </Link>
              {currentUser && (
                <Link
                  to={`/profile/${currentUser.principal}`}
                  className="text-sm font-medium flex items-center gap-1.5"
                  onClick={() => setMenuOpen(false)}
                  data-ocid="nav.mobile.profile.link"
                >
                  <User className="w-3.5 h-3.5" />
                  {currentUser.name || currentUser.username}
                </Link>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                data-ocid="nav.mobile.logout.button"
              >
                Logout
              </Button>
            </>
          )}
          {!isLoggedIn && (
            <Button
              size="sm"
              onClick={() => {
                navigate("/login");
                setMenuOpen(false);
              }}
              data-ocid="nav.mobile.login.button"
            >
              Sign In
            </Button>
          )}
        </div>
      )}
    </nav>
  );
}
