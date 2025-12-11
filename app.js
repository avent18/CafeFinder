// Initialize map
const map = L.map('map').setView([28.6139, 77.2090], 13); // Default: New Delhi

// OSM Tiles
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  //s = subdomain for images load,  Used for load balancing by OSM tile servers. s = a,b,c
  //x tile column starts from 0 at west and to towards easat, y tile row Starts from 0 at the top (north) and increases going downward (south).
  // z zoom level  z = 0 will show entire world in single line incresing the z will double the lines in both x and y
  maxZoom: 19,
}).addTo(map);

// User marker
let userMarker;
let userLatLng;
let routingControl;

// Marker groups
const cafeGroup = L.layerGroup().addTo(map);
const restaurantGroup = L.layerGroup().addTo(map);

// Icons
const cafeIcon = L.icon({ iconUrl: 'https://cdn-icons-png.flaticon.com/512/1046/1046784.png', iconSize: [32, 32] });
const restaurantIcon = L.icon({ iconUrl: 'https://cdn-icons-png.flaticon.com/512/3075/3075977.png', iconSize: [32, 32] });

// Get user location
if (navigator.geolocation) {
  navigator.geolocation.getCurrentPosition(pos => {
    userLatLng = [pos.coords.latitude, pos.coords.longitude];
    map.setView(userLatLng, 15);
    userMarker = L.marker(userLatLng).addTo(map).bindPopup("You are here").openPopup();
  }, () => alert("Using default location."));
}

// Search button
document.getElementById('search-btn').addEventListener('click', searchPlaces);

// Toggle visibility
document.getElementById('toggle-cafe').addEventListener('change', e => {
  e.target.checked ? map.addLayer(cafeGroup) : map.removeLayer(cafeGroup);
});
document.getElementById('toggle-restaurant').addEventListener('change', e => {
  e.target.checked ? map.addLayer(restaurantGroup) : map.removeLayer(restaurantGroup);
});

// Search places using Overpass API
async function searchPlaces() {
  const city = document.getElementById('city').value;
  const radius = parseInt(document.getElementById('radius').value) || 1500;
  const minRating = parseInt(document.getElementById('rating').value);

  // Recenter map if city provided
  if (city) {
    const cityRes = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${city}`);
    const cityData = await cityRes.json();
    if (cityData.length > 0) {
      const loc = [cityData[0].lat, cityData[0].lon];
      map.setView(loc, 14);
      userLatLng = loc;
      if (userMarker) userMarker.setLatLng(loc);
    }
  }

  const center = map.getCenter();

  // Overpass API query: cafes and restaurants
  const query = `
    [out:json][timeout:25];
    (
      node["amenity"="cafe"](around:${radius},${center.lat},${center.lng});
      node["amenity"="restaurant"](around:${radius},${center.lat},${center.lng});
    );
    out body;
  `;
  const url = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`;
  const res = await fetch(url);
  const data = await res.json();

  // Clear previous markers
  cafeGroup.clearLayers();
  restaurantGroup.clearLayers();

  const cafeMarkers = [];
  const restaurantMarkers = [];

  data.elements.forEach(place => {
    const lat = place.lat;
    const lon = place.lon;
    const name = place.tags.name || "Unknown";

    // Approx rating for demo
    const rating = Math.floor(Math.random() * 5) + 1;
    if (rating < minRating) return;

    const popupContent = `<b>${name}</b><br>Rating: ${rating}⭐<br>
      <button onclick="getDirections(${lat}, ${lon})">Get Directions</button>`;

    if (place.tags.amenity === "cafe") {
      const marker = L.marker([lat, lon], { icon: cafeIcon }).bindPopup(popupContent);
      cafeGroup.addLayer(marker);
      cafeMarkers.push([lat, lon]);
    } else if (place.tags.amenity === "restaurant") {
      const marker = L.marker([lat, lon], { icon: restaurantIcon }).bindPopup(popupContent);
      restaurantGroup.addLayer(marker);
      restaurantMarkers.push([lat, lon]);
    }
  });

  // Zoom to fit all markers
  const allMarkers = cafeMarkers.concat(restaurantMarkers);
  if (allMarkers.length > 0) {
    const bounds = L.latLngBounds(allMarkers);
    map.fitBounds(bounds, { padding: [50, 50] });
  }
}

// Directions
function getDirections(lat, lon) {
  if (routingControl) map.removeControl(routingControl);

  routingControl = L.Routing.control({
    waypoints: [
      L.latLng(userLatLng[0], userLatLng[1]),
      L.latLng(lat, lon)
    ],
    routeWhileDragging: false
  }).addTo(map);
}
