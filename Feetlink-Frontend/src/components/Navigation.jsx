import React from "react";
import { Link, useLocation } from "react-router-dom";

const Navigation = ({ vehicles }) => {
  const location = useLocation();

  return (
    <header className="app-header">
      <div className="header-content">
        <h1>FleetLink - Vehicle Booking System</h1>
        <nav className="main-nav">
          <Link
            to="/search"
            className={location.pathname === "/search" ? "active" : ""}
          >
            Search & Book
          </Link>

          <Link
            to="/add-vehicle"
            className={location.pathname === "/add-vehicle" ? "active" : ""}
          >
            Add Vehicle
          </Link>

          <Link
            to="/bookings"
            className={location.pathname === "/bookings" ? "active" : ""}
          >
            My Bookings
          </Link>

          {/* Static Show All Fleet Vehicles button */}
          <Link to="/fleet-vehicles" className="fleet-vehicles-btn">
            Show All Fleet Vehicles
          </Link>
        </nav>
      </div>
    </header>
  );
};

export default Navigation;
