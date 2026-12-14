// The "done / ok / correct" green. It is a status colour, not the brand: a company's brand change must not recolour a completed state.
// Mirrors --success-* in colors.css (src/brand.test.ts checks they agree). TypeScript view-models read it where CSS variables cannot reach.
export const SUCCESS = { base: '#86BC25', deep: '#4c7a10', text: '#3f6a0a', 50: '#fbfdf6', 100: '#f6f9ef', 200: '#eef7dc', 300: '#c9e39a', 400: '#b7d58a' } as const;
