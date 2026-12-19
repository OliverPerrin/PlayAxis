import { lazy, Suspense } from "react";
import { Loading } from "../ui";

// Leaflet is large and only a few pages draw a map.
const PointMapCanvas = lazy(() => import("./PointMapCanvas"));

export default function PointMap(props) {
  return (
    <Suspense fallback={<Loading text="Loading map" />}>
      <PointMapCanvas {...props} />
    </Suspense>
  );
}
