import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        madrasah: {
          green: "#0F5132",
          gold: "#D4AF37",
          blue: "#0F4C5C",
          cream: "#F8F7F2"
        }
      }
    },
  },
  plugins: [],
};
export default config;
