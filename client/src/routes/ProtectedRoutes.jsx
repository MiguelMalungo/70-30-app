import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Backend types: MENTOR, MENTEE (the resident), APPRENTICE and ADMIN. MASTER is an older app name
// for the mentor. The apprentice is its own pro-side role, not a resident.
const normalizeRole = (role) => {
    const r = (role || '').toUpperCase();
    if (r === 'MASTER') return 'MENTOR';
    return r;
};

export const ProtectedRoute = ({ allowedRoles = [] }) => {
    const { user, loading, getRoleRedirect } = useAuth();

    if (loading) {
        return <div className="placeholder-view">Loading...</div>;
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    const userRole = normalizeRole(user.role);
    const allowed = allowedRoles.map(normalizeRole);

    // If roles are specified and user role isn't included, redirect to their dashboard
    if (allowed.length > 0 && !allowed.includes(userRole)) {
        return <Navigate to={getRoleRedirect(userRole)} replace />;
    }

    return <Outlet />;
};
