/**
 * The map page shown inside the WebView: Leaflet + OpenStreetMap tiles (free, no key). A pin is fixed
 * at the centre of the view — the person moves the map under it. The page tells the app where the
 * pin ended up (only once zoomed in enough to be precise) and obeys `setCenter` commands from the app.
 */
export const MIN_PICK_ZOOM = 15;

export function buildMapHtml(initial: { lat: number; lng: number; zoom: number }): string {
  return `<!DOCTYPE html>
<html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<style>
  html, body, #map { margin: 0; height: 100%; width: 100%; }
  #pin { position: absolute; left: 50%; top: 50%; width: 26px; height: 26px; margin: -52px 0 0 -13px;
    z-index: 1000; pointer-events: none; }
  #pin i { display: block; width: 26px; height: 26px; border-radius: 50% 50% 50% 0; background: #dc2626;
    border: 3px solid #fff; box-shadow: 0 3px 8px rgba(0,0,0,.4); transform: rotate(-45deg); box-sizing: border-box; }
  #pin i::after { content: ''; position: absolute; top: 7px; left: 7px; width: 6px; height: 6px; border-radius: 50%; background: #fff; }
  #pin b { position: absolute; left: 50%; top: 31px; width: 10px; height: 4px; margin-left: -5px; border-radius: 50%;
    background: rgba(0,0,0,.25); }
  #zoomHint { position: absolute; left: 50%; top: 10px; transform: translateX(-50%); z-index: 1000;
    background: rgba(15,30,74,.88); color: #fff; font: 600 13px sans-serif; padding: 7px 12px; border-radius: 16px;
    display: none; }
</style>
</head><body>
<div id="map"></div>
<div id="pin"><i></i><b></b></div>
<div id="zoomHint">Zoom in to place the pin exactly</div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
  var MIN_ZOOM = ${MIN_PICK_ZOOM};
  var map = L.map('map', { zoomControl: true }).setView([${initial.lat}, ${initial.lng}], ${initial.zoom});
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap'
  }).addTo(map);
  var programmatic = false;
  var hint = document.getElementById('zoomHint');
  function post(msg) { window.ReactNativeWebView.postMessage(JSON.stringify(msg)); }
  map.on('zoomend moveend', function () {
    hint.style.display = map.getZoom() < MIN_ZOOM ? 'block' : 'none';
  });
  map.on('moveend', function () {
    if (programmatic) { programmatic = false; return; }
    if (map.getZoom() < MIN_ZOOM) return;
    var c = map.getCenter();
    post({ type: 'move', lat: c.lat, lng: c.lng });
  });
  // Called by the app after a search result / current location.
  window.setCenter = function (lat, lng, zoom) {
    programmatic = true;
    map.setView([lat, lng], zoom);
    // moveend may not fire when the view did not change; do not stay stuck in "programmatic".
    setTimeout(function () { programmatic = false; }, 700);
  };
  post({ type: 'ready' });
</script>
</body></html>`;
}
