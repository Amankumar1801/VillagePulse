/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        // VillagePulse Brand Colors
        forest: {
          DEFAULT: "#102D24",
          50: "#E8F0ED",
          100: "#C5D8CE",
          200: "#9EBFB2",
          300: "#77A695",
          400: "#578F7A",
          500: "#3A7860",
          600: "#286447",
          700: "#1E4F37",
          800: "#163B2E",
          900: "#102D24",
          950: "#0A1E18",
        },
        emerald: {
          DEFAULT: "#163B2E",
          brand: "#163B2E",
        },
        green: {
          fresh: "#6EA982",
          secondary: "#286447",
          sage: "#D8E7D2",
        },
        ivory: {
          DEFAULT: "#F5F1E8",
          warm: "#F5F1E8",
          cream: "#FAF9F5",
        },
        gold: {
          muted: "#C88C45",
          soft: "#E5A84F",
        },
        charcoal: "#252925",
        // Semantic
        brand: {
          primary: "#163B2E",
          secondary: "#286447",
          accent: "#6EA982",
          gold: "#C88C45",
          sage: "#D8E7D2",
          text: "#252925",
          bg: "#F5F1E8",
          surface: "#FAF9F5",
        },
      },
      fontFamily: {
        manrope: ["Manrope", "sans-serif"],
        inter: ["Inter", "sans-serif"],
        sans: ["Inter", "sans-serif"],
      },
      fontSize: {
        "2xs": "0.625rem",
      },
      backgroundImage: {
        "gradient-forest": "linear-gradient(135deg, #102D24 0%, #163B2E 50%, #286447 100%)",
        "gradient-sage": "linear-gradient(135deg, #D8E7D2 0%, #F5F1E8 100%)",
        "gradient-gold": "linear-gradient(135deg, #C88C45 0%, #E5A84F 100%)",
      },
      boxShadow: {
        card: "0 1px 3px 0 rgba(16,45,36,0.08), 0 1px 2px -1px rgba(16,45,36,0.06)",
        "card-hover": "0 4px 12px 0 rgba(16,45,36,0.12), 0 2px 4px -1px rgba(16,45,36,0.08)",
        sidebar: "2px 0 20px 0 rgba(16,45,36,0.15)",
        modal: "0 20px 60px 0 rgba(16,45,36,0.25)",
      },
      animation: {
        "count-up": "countUp 1s ease-out forwards",
        "fade-in": "fadeIn 0.3s ease-out",
        "slide-in-left": "slideInLeft 0.3s ease-out",
        "slide-in-right": "slideInRight 0.3s ease-out",
        "slide-up": "slideUp 0.3s ease-out",
      },
      keyframes: {
        countUp: {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideInLeft: {
          "0%": { opacity: "0", transform: "translateX(-20px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        slideInRight: {
          "0%": { opacity: "0", transform: "translateX(20px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(20px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      borderRadius: {
        lg: "0.75rem",
        xl: "1rem",
        "2xl": "1.25rem",
      },
    },
  },
  plugins: [],
};
