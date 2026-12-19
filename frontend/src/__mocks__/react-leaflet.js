// Leaflet needs a real layout to draw, so tests only render what is on the map.
const map = {
  setView() {},
  flyTo() {},
  fitBounds() {},
  invalidateSize() {},
  getZoom: () => 13,
  getContainer: () => document.body,
  project: () => ({ x: 0, y: 0 }),
};

export const MapContainer = ({ children }) => <div>{children}</div>;
export const Marker = ({ children }) => <div>{children}</div>;
export const Popup = ({ children }) => <div>{children}</div>;
export const TileLayer = () => null;
export const useMap = () => map;
export const useMapEvents = () => map;
