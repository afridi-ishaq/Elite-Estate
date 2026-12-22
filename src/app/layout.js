import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Providers from "./providers";
import AdminSidebar from "@/components/admin/AdminSidebar";
import "./globals.css";
import "leaflet/dist/leaflet.css";
import FloatingAIAssistant from "@/components/FloatingAIAssistant";


export const metadata = {
  title: {
    default: "Elite Estates | Find Your Dream Property",
    template: "%s | Elite Estates",
  },
  description: "Luxury Real Estate Platform",
};

export default function RootLayout({
  children,
}) {
  return (
    <html lang="en">
      <body className="bg-[#F8F7F4] text-[#1A1A1A]">
        <Providers>
          <Navbar />
          
          {children}

<FloatingAIAssistant />

<Footer />
        </Providers>
      </body>
    </html>
  );
}