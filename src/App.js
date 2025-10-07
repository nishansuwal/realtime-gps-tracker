import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import MapTracker from "./MapTracker";
import Simulator from "./Simulator";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<MapTracker />} />
        <Route path="/simulator" element={<Simulator />} />
      </Routes>
    </Router>
  );
}

export default App;
