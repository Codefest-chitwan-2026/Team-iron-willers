// Entry point for frontend/src/simulations/.
// Kept as plain JS (no JSX) since Vite's default esbuild loader only
// parses JSX in .jsx/.tsx files. The actual dispatcher component lives
// in ./Dispatcher.jsx.
export { default } from './Dispatcher.jsx';
