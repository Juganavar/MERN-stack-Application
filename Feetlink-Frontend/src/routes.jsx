// src/routes.jsx
import React from "react";
import { Routes, Route, Link, useLocation } from "react-router-dom";
import AddVehicle from "./components/AddVehicle";
import SearchAndBook from "./components/SearchAndBook";
import BookingManagement from "./components/BookingManagement";
import FleetVehicles from "./components/FleetVehicles";

function AppRoutes({ vehicles, vehiclesLoading, showVehicles, handleVehicleAdded }) {
  const location = useLocation();

  return (
    <>
      <Routes>
        <Route
          path="/"
          element={
            <SearchAndBook
              showVehicles={showVehicles}
              vehiclesLoading={vehiclesLoading}
              vehicles={vehicles}
            />
          }
        />
        <Route
          path="/search"
          element={
            <SearchAndBook
              showVehicles={showVehicles}
              vehiclesLoading={vehiclesLoading}
              vehicles={vehicles}
            />
          }
        />
        <Route
          path="/add-vehicle"
          element={
            <AddVehicle
              onVehicleAdded={handleVehicleAdded}
              showVehicles={showVehicles}
              vehiclesLoading={vehiclesLoading}
              vehicles={vehicles}
            />
          }
        />
        <Route path="/bookings" element={<BookingManagement />} />
        <Route path="/fleet-vehicles" element={<FleetVehicles />} />
        <Route
          path="*"
          element={
            <div className="not-found">
              <h2>Page Not Found</h2>
              <p>The page you're looking for doesn't exist.</p>
              <Link to="/search" className="back-link">
                Go back to Search & Book
              </Link>
            </div>
          }
        />
        
      </Routes>
    </>
  );
}

export default AppRoutes;
