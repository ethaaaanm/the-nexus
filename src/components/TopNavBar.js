import React from "react";
import { Link, NavLink } from "react-router-dom";
import logo from "../res/images/logo_green.svg";

const TopNavBar = () => (
  <header className="site-header">
    <div className="wrap">
      <Link to="/" className="home-link"><img src={logo} alt="The Nexus home" /></Link>
      <nav aria-label="Main">
        <NavLink to="/">Home</NavLink>
        <NavLink to="/players">Players</NavLink>
        <NavLink to="/stats">Stats</NavLink>
        <NavLink to="/about">About</NavLink>
      </nav>
    </div>
  </header>
);

export default TopNavBar;
