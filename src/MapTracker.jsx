import React, { useEffect, useRef, useState } from "react";
import io from "socket.io-client";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// const socket = io(); // connects to your Node server
// const socket = io("http://localhost:3000", {
//   transports: ["websocket"],
// });
// const socket = io("http://192.168.0.103:4000", {
//   transports: ["websocket"],
// });
const socket = io("http://192.168.0.103:4000", {
  transports: ["websocket"],
});

const colors = ["red", "blue", "green", "orange", "purple", "brown", "black"];
const colorFor = (id) => colors[Math.abs(hashCode(id)) % colors.length];
const hashCode = (s) =>
  s.split("").reduce((a, b) => ((a << 5) - a + b.charCodeAt(0)) | 0, 0);

export default function MapTracker() {
  const mapRef = useRef(null);
  const markersRef = useRef(new Map());
  const trailsRef = useRef(new Map());
  const [devices, setDevices] = useState([]);

  useEffect(() => {
    // init map
    const map = L.map("map").setView([27.7172, 85.324], 8);
    mapRef.current = map;

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "© OpenStreetMap",
    }).addTo(map);

    socket.on("snapshot", (list) => {
      console.log("📥 Snapshot received:", list);

      list.forEach((item) => upsertDevice(item));
      setDevices(Array.from(markersRef.current.keys()));
    });

    socket.on("deviceLocation", (msg) => {
      upsertDevice(msg);
      setDevices(Array.from(markersRef.current.keys()));
    });

    function upsertDevice({ deviceId, lat, lng, meta }) {
      if (typeof lat !== "number" || typeof lng !== "number") return;
      const latlng = L.latLng(lat, lng);
      const map = mapRef.current;
      const markers = markersRef.current;
      const trails = trailsRef.current;

      let marker = markers.get(deviceId);
      if (!marker) {
        const icon = L.divIcon({
          className: "device-marker",
          html: `<div style='display:flex;align-items:center;gap:6px'>
                   <div style='width:12px;height:12px;border-radius:50%;background:${colorFor(
                     deviceId
                   )}'></div>
                   <div style='font-weight:bold'>${deviceId}</div>
                 </div>`,
        });
        marker = L.marker(latlng, { icon }).addTo(map);
        markers.set(deviceId, marker);

        trails.set(deviceId, [latlng]);
        const poly = L.polyline(trails.get(deviceId), {
          color: colorFor(deviceId),
          weight: 3,
        }).addTo(map);
        poly._deviceId = deviceId;
      } else {
        marker.setLatLng(latlng);
        const arr = trails.get(deviceId) || [];
        arr.push(latlng);
        if (arr.length > 200) arr.shift();
        trails.set(deviceId, arr);

        map.eachLayer((layer) => {
          if (layer instanceof L.Polyline && layer._deviceId === deviceId) {
            layer.setLatLngs(arr);
          }
        });
      }
    }

    return () => {
      socket.off("snapshot");
      socket.off("deviceLocation");
      map.remove();
    };
  }, []);

  return (
    <div style={{ height: "100vh", display: "flex" }}>
      <div
        style={{
          width: "220px",
          background: "#fff",
          padding: "10px",
          overflowY: "auto",
        }}
      >
        <h4>Devicessss</h4>
        {devices.map((id) => (
          <div
            key={id}
            style={{ marginBottom: "6px", cursor: "pointer" }}
            // onClick={() => {
            //   const m = markersRef.current.get(id);
            //   if (m) mapRef.current.panTo(m.getLatLng());
            // }}
            onClick={() => {
              const map = mapRef.current;
              const marker = markersRef.current.get(id);
              if (marker && map) {
                const latlng = marker.getLatLng();

                // Smooth zoom and center
                map.flyTo(latlng, 17, {
                  animate: true,
                  duration: 1.5, // seconds
                });

                // Optional popup showing info
                marker
                  .bindPopup(
                    `<b>${id}</b><br>Lat: ${latlng.lat.toFixed(
                      5
                    )}<br>Lng: ${latlng.lng.toFixed(5)}`
                  )
                  .openPopup();
              }
            }}
          >
            <span
              style={{
                display: "inline-block",
                width: "10px",
                height: "10px",
                borderRadius: "50%",
                background: colorFor(id),
                marginRight: "6px",
              }}
            ></span>
            {id}
          </div>
        ))}
      </div>
      <div id="map" style={{ flex: 1 }}></div>
    </div>
  );
}
