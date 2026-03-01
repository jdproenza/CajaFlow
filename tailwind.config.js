/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
        "./components/**/*.{js,ts,jsx,tsx}", // Added components dir just in case, though usually under src
        "./**/*.{js,ts,jsx,tsx}" // Catch-all for root files like App.tsx if they are in root
    ],
    darkMode: "class",
    theme: {
        extend: {
            colors: {
                "primary": "#2563eb", // blue-600 logic
                "background-light": "#f8fafc", // slate-50
                "background-dark": "#0f172a", // slate-900
                "success": "#10b981",
                "danger": "#ef4444"
            },
            fontFamily: {
                "sans": ["Inter", "sans-serif"],
                "display": ["Outfit", "sans-serif"],
            },
            boxShadow: {
                'premium': '0 10px 40px -10px rgba(0,0,0,0.08)',
                'premium-blue': '0 8px 30px rgba(37, 99, 235, 0.25)',
                'premium-emerald': '0 8px 30px rgba(16, 185, 129, 0.25)',
            }
        },
    },
    plugins: [],
}
