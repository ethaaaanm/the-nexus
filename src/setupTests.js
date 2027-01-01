import "@testing-library/jest-dom";
import { TextDecoder, TextEncoder } from "util";

// React Router needs these, and the test browser (jsdom) doesn't have them.
Object.assign(global, { TextDecoder, TextEncoder });
window.scrollTo = () => {};
