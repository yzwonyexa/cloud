import "./globals.css";

export const metadata = {
  title: "Private Cloud",
  description: "Single-account private file manager"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
