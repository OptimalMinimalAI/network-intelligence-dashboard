/** @type {import('tailwindcss').Config} */
export default {
    darkMode: ["class"],
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            fontFamily: {
                'trend-five': ['Oswald', 'sans-serif'],
                'trend-one': ['Lato', 'sans-serif'],
                'tomorrow': ['Tomorrow', 'monospace'],
                sans: ['Tomorrow', 'monospace'], // Default to Tomorrow per brand guide
            },
        },
    },
    plugins: [],
}
