import "@testing-library/jest-dom";

// Browser features the app uses that jsdom does not provide.
HTMLDialogElement.prototype.showModal = function showModal() {
  this.open = true;
};
HTMLDialogElement.prototype.close = function close() {
  this.open = false;
};
window.scrollTo = () => {};
window.ResizeObserver = class {
  observe() {}
  disconnect() {}
};
