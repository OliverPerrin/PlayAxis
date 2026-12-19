import { ExclamationCircleIcon } from "@heroicons/react/24/outline";

export function Loading({ text = "Loading the latest data" }) {
  return (
    <div className="loading-state" role="status">
      <span className="loader" />
      {text}
    </div>
  );
}

export function ErrorState({ message, retry }) {
  return (
    <div className="notice error" role="alert">
      <ExclamationCircleIcon />
      <div>
        <strong>We couldn’t load this just now</strong>
        <p>{message}</p>
        {retry && (
          <button className="text-button" onClick={retry}>
            Try again
          </button>
        )}
      </div>
    </div>
  );
}

/** Why a form or button did not work. Renders nothing without a message. */
export function ActionError({ message }) {
  if (!message) return null;
  return (
    <p className="notice error" role="alert">
      {message}
    </p>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="empty-state">
      <span className="empty-symbol" aria-hidden="true" />
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function EmptyPanel(props) {
  return (
    <section className="panel">
      <EmptyState {...props} />
    </section>
  );
}

/**
 * Shows a `useResource` result: loading first, then its children. If a refresh
 * fails, the error appears above the data that is already on screen.
 */
export function ResourceState({ resource, children }) {
  if (resource.loading && !resource.data) return <Loading />;
  return (
    <>
      {resource.error && (
        <ErrorState message={resource.error} retry={resource.reload} />
      )}
      {(!resource.error || resource.data) && children}
    </>
  );
}
