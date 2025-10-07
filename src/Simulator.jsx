import React, { useEffect, useState } from "react";
import io from "socket.io-client";

const socket = io("192.168.0.103:4000", {
  transports: ["websocket"],
});

export default function Simulator() {
  const [status, setStatus] = useState("Requesting location...");
  const [coords, setCoords] = useState(null);

  useEffect(() => {
    const deviceId = "mobile_" + Math.floor(Math.random() * 1000);

    function sendPosition(pos) {
      const data = {
        deviceId,
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        meta: {
          speed: pos.coords.speed || 0,
          accuracy: pos.coords.accuracy,
        },
      };
      socket.emit("location", data);
      console.log("✅ Sent GPS:", data);
      setCoords(data);
      setStatus(
        `📡 Lat: ${data.lat.toFixed(6)} | Lng: ${data.lng.toFixed(
          6
        )} | ±${Math.round(data.meta.accuracy)}m`
      );
    }

    function error(err) {
      console.error("❌ Error getting position:", err);
      setStatus("Error getting location: " + err.message);
    }

    const watcher = navigator.geolocation.watchPosition(sendPosition, error, {
      enableHighAccuracy: true,
      maximumAge: 0,
      timeout: 10000,
    });

    return () => navigator.geolocation.clearWatch(watcher);
  }, []);

  return (
    <div
      style={{
        fontFamily: "sans-serif",
        textAlign: "center",
        marginTop: "40px",
      }}
    >
      <h2>📱 Live GPS Simulator</h2>
      <p>{status}</p>
      {coords && (
        <div>
          <p>Device ID: {coords.deviceId}</p>
          <p>Speed: {coords.meta.speed.toFixed(2)} m/s</p>
        </div>
      )}
    </div>
  );
}
