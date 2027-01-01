import { React, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { FiMenu, FiX } from "react-icons/fi"; 

import "./components.css";
import logo from "../res/images/logo_green.svg"

const TopNavBar = () => {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const location = useLocation();

    const toggleMobileMenu = () => {
        setMobileMenuOpen(prev => !prev);
    };

    const closeMenu = () => setMobileMenuOpen(false);

    return (
        <header className="topnavbar">
            <div className="logo">
                <NavLink to="/" onClick={closeMenu}>
                    <img src={logo} alt="Nexus Logo" />
                </NavLink>
            </div>

            <div className={`mobile-menu-icon ${mobileMenuOpen ? "open" : ""}`} onClick={toggleMobileMenu}>
                {mobileMenuOpen ? <FiX size={24} /> : <FiMenu size={24} />}
            </div>
            <nav className={`navbar-right ${mobileMenuOpen ? "open" : ""}`}>
                <ul className="navbar-links">
                    <li><NavLink to="/" onClick={closeMenu} className={({ isActive }) => isActive ? 'active' : ''}>HOME</NavLink></li>
                    <li><NavLink to="/stats" onClick={closeMenu} className={location.pathname.startsWith("/stats") || location.pathname === "/input-stats" ? 'active' : ''}>STATS</NavLink></li>
                    <li><NavLink to="/about" onClick={closeMenu} className={({ isActive }) => isActive ? 'active' : ''}>ABOUT</NavLink></li>
                    <li><NavLink to="/admin" onClick={closeMenu} className={({ isActive }) => isActive ? 'active' : ''}>ADMIN</NavLink></li>
                </ul>
            </nav>
        </header>
    );
};

export default TopNavBar;