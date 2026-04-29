import { Map, Marker, ZoomControl } from "pigeon-maps";

function tileUrl(x, y, z) {
  return `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
}

export default function MiniRentalMap({
  latitude,
  longitude,
  zoom = 15,
  height = 220,
  width = 320,
  className = "",
}) {
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return (
      <div
        className={`flex items-center justify-center rounded-lg border border-dashed border-gray-200 bg-gray-50 text-xs text-gray-500 ${className}`}
        style={{ height }}
      >
        No location
      </div>
    );
  }

  const center = [lat, lng];
  
  return (
    <div className={`overflow-hidden rounded-lg border border-gray-200 ${className}`}>
      <Map
        defaultCenter={center}
        defaultZoom={zoom}
        height={height}
        width={width}
        metaWheelZoom
        provider={tileUrl}
      >
        <ZoomControl />
        <Marker anchor={center} />
      </Map>
    </div>
  );
}
