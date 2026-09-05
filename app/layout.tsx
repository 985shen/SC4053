import "./globals.css";
import { Providers } from "@/components/providers";
export const metadata = {
  title: "Kronosight",
  description: "Sepolia prediction markets",
};
export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
