import { Component } from "react";

/** Keeps the navigation usable when a page fails to load or render. */
export default class PageBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section className="panel empty-state" role="alert">
        <h2>This page needs another try.</h2>
        <p>Something unexpected happened while loading it.</p>
        <button
          className="button primary"
          onClick={() => window.location.reload()}
        >
          Reload page
        </button>
      </section>
    );
  }
}
