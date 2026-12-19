import { safeURL } from "../../utils/links";

/** A provider's picture. It disappears rather than showing a broken image. */
export default function RemoteImage({ src, alt = "", ...props }) {
  const url = safeURL(src);
  if (!url) return null;
  return (
    <img
      src={url}
      alt={alt}
      loading="lazy"
      onError={(event) => {
        event.currentTarget.style.display = "none";
      }}
      {...props}
    />
  );
}
