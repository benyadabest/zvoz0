/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [require("daisyui")],
  daisyui: {
    themes: [
      {
        zvozPurple: {
          "primary": "#6B46C1",          // Royal purple
          "primary-focus": "#553C9A",    // Darker purple
          "primary-content": "#ffffff",  // White text on purple
          "secondary": "#9F7AEA",        // Light purple
          "secondary-focus": "#805AD5",  // Medium purple
          "secondary-content": "#ffffff",
          "accent": "#D6BCFA",           // Very light purple
          "accent-focus": "#B794F4",
          "accent-content": "#44337A",
          "neutral": "#2D3748",
          "neutral-focus": "#1A202C",
          "neutral-content": "#ffffff",
          "base-100": "#ffffff",
          "base-200": "#F7FAFC",
          "base-300": "#EDF2F7",
          "base-content": "#1A202C",
          "info": "#3182CE",
          "success": "#38A169",
          "warning": "#D69E2E",
          "error": "#E53E3E",
        },
      },
    ],
  },
}
