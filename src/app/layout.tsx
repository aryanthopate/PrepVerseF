
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from "@/context/auth-context";
import { ThemeProvider } from "@/components/theme-provider";
import { FocusZoneProvider } from "@/context/focus-zone-context";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "PrepVerse",
  description: "A modern platform for personalized learning.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <AuthProvider>
            <FocusZoneProvider>
              {children}
              <Toaster />
            </FocusZoneProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

    
