// src/components/FleetVehicles.jsx
import React, { useEffect, useState } from "react";
import { getAllVehicles } from "../services/api";
import LoadingSpinner from "./LoadingSpinner";

const FleetVehicles = () => {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchVehicles = async () => {
    setLoading(true);
    try {
      const response = await getAllVehicles();
      const vehicleData = response.data?.data || response.data || [];
      setVehicles(Array.isArray(vehicleData) ? vehicleData : []);
    } catch (error) {
      console.error("Failed to fetch vehicles:", error);
      setVehicles([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
  }, []);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + " " + date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div className="fleet-vehicles-page">
      <h2>All Fleet Vehicles ({vehicles.length})</h2>

      {loading ? (
        <div className="loading-section">
          <LoadingSpinner />
          <p>Loading vehicles...</p>
        </div>
      ) : vehicles.length === 0 ? (
        <p>No vehicles found in the fleet.</p>
      ) : (
        <div className="vehicles-grid">
          {vehicles.map((vehicle) => (
            <div key={vehicle._id} className="vehicle-card fleet-vehicle">
              <div className="vehicle-header">
                <h4>{vehicle.name}</h4>
                <span className="vehicle-status">In Fleet</span>
              </div>
              <div className="vehicle-details">
                <p><strong>Capacity:</strong> {vehicle.capacityKg.toLocaleString()} KG</p>
                <p><strong>Tyres:</strong> {vehicle.tyres}</p>
                {vehicle.createdAt && (
                  <p><strong>Added:</strong> {formatDate(vehicle.createdAt)}</p>
                )}
              </div>
              
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default FleetVehicles;
