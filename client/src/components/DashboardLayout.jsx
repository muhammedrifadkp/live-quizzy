import React, { useEffect } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { logout } from "../services/operations/AuthAPIs";
import { useDispatch, useSelector } from "react-redux";
import {
  FaUser,
  FaPlus,
  FaList,
  FaHistory,
  FaSignOutAlt,
  FaChartBar,
} from "react-icons/fa";

const DashboardLayout = ({ children }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSelector((state) => state.auth);

  // Redirect to appropriate dashboard on mount
  useEffect(() => {
    if (
      location.pathname === "/dashboard" &&
      (user.role === "admin" || user.role === "teacher")
    ) {
      // Don't redirect, let Profile component handle it
    }
  }, [location.pathname, user.role]);

  const isActive = (path) => {
    if (path === "/dashboard") {
      return location.pathname === "/dashboard";
    }
    return location.pathname.includes(path);
  };

  const NavItem = ({ to, icon: Icon, label, exact = false }) => {
    const active = exact ? location.pathname === to : isActive(to);

    return (
      <NavLink
        to={to}
        className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl font-medium transition-all duration-200 ${
          active
            ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg"
            : "text-gray-700 hover:bg-gray-100"
        }`}
      >
        <Icon
          className={`text-lg ${active ? "text-white" : "text-gray-600"}`}
        />
        <span className="hidden md:inline">{label}</span>
      </NavLink>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-indigo-50">
      {/* Navigation Bar */}
      <nav className="bg-white shadow-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center">
              <Link to="/dashboard" className="flex items-center space-x-3">
                <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xl">
                  Q
                </div>
                <span className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent hidden sm:inline">
                  Quizzy
                </span>
              </Link>
            </div>

            {/* Navigation Links */}
            <div className="flex items-center space-x-2">
              <NavItem to="/dashboard" icon={FaUser} label="Dashboard" exact />

              {user.role === "admin" || user.role === "teacher" ? (
                <>
                  <NavItem
                    to="/dashboard/create-quiz"
                    icon={FaPlus}
                    label="Create"
                  />
                  <NavItem icon={FaList} label="Quizzes" />
                  <NavItem
                    to="/dashboard/history"
                    icon={FaHistory}
                    label="History"
                  />
                </>
              ) : (
                <NavItem
                  to="/dashboard/history"
                  icon={FaHistory}
                  label="History"
                />
              )}
            </div>

            {/* User Menu */}
            <div className="flex items-center space-x-4">
              {/* User Info */}
              <div className="hidden lg:flex items-center space-x-3 bg-gray-100 rounded-xl px-4 py-2">
                <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white w-8 h-8 rounded-full flex items-center justify-center font-semibold text-sm">
                  {user.username?.charAt(0).toUpperCase()}
                </div>
                <div className="text-left">
                  <p className="text-sm font-semibold text-gray-800">
                    {user.username}
                  </p>
                  <p className="text-xs text-gray-600 capitalize">
                    {user.role}
                  </p>
                </div>
              </div>

              {/* Logout Button */}
              <button
                onClick={() => logout(dispatch, navigate)}
                className="flex items-center space-x-2 bg-red-50 text-red-600 hover:bg-red-100 px-4 py-2.5 rounded-xl font-medium transition-all duration-200"
              >
                <FaSignOutAlt />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="text-center text-sm text-gray-600">
            <p>© 2026 Quizzy. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default DashboardLayout;
