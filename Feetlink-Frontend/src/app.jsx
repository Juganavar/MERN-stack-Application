import React, { useState, useEffect } from "react";
import { BrowserRouter as Router } from "react-router-dom";
import AppRoutes from "./routes";
import Navigation from "./components/Navigation";
import { getAllVehicles } from "./services/api";

function App() {
  const [vehicles, setVehicles] = useState([]);
  const [vehiclesLoading, setVehiclesLoading] = useState(false);
  const [showVehicles, setShowVehicles] = useState(false);

  const fetchVehicles = async () => {
    setVehiclesLoading(true);
    try {
      const response = await getAllVehicles();
      const vehicleData = response.data?.data || response.data || [];
      setVehicles(Array.isArray(vehicleData) ? vehicleData : []);
    } catch (error) {
      console.error("Failed to fetch vehicles:", error);
      setVehicles([]);
    } finally {
      setVehiclesLoading(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
  }, []);

  const toggleVehiclesList = () => {
    setShowVehicles(!showVehicles);
    if (!showVehicles) {
      fetchVehicles();
    }
  };

  const handleVehicleAdded = () => {
    fetchVehicles();
  };

  return (
    <Router>
      <div className="app">
        <Navigation
          vehicles={vehicles}
          vehiclesLoading={vehiclesLoading}
          toggleVehiclesList={toggleVehiclesList}
          showVehicles={showVehicles}
        />

        <main className="app-main">
          <AppRoutes
            vehicles={vehicles}
            vehiclesLoading={vehiclesLoading}
            showVehicles={showVehicles}
            handleVehicleAdded={handleVehicleAdded}
          />
        </main>

        <footer className="app-footer">
          <p>&copy; 2024 FleetLink. All rights reserved.</p>
        </footer>
      </div>
    </Router>
  );
}

export default App;
