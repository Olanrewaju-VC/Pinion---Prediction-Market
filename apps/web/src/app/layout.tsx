import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Providers } from "@/components/ConvexClientProvider";
import "./globals.css";

export const metadata: Metadata = { title: "Pinion", description: "Trade on real-world events in Naira." };

const themeScript = `try{var t=localStorage.getItem('pinion-theme');if(t==='light')document.documentElement.classList.remove('dark')}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: "try{if(localStorage.getItem(\"pinion-sidebar-collapsed\")===\"1\")document.documentElement.dataset.sb=\"1\"}catch(e){}" }} />
        <link
          href="https://fonts.googleapis.com/css2?family=Commissioner:wght@400;500;600;700&family=Red+Hat+Display:wght@600;700&family=Red+Hat+Mono:wght@500;600&display=swap"
          rel="stylesheet"
        />
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block" rel="stylesheet" />
      </head>
      <body className="bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background font-body antialiased"><Providers>{children}</Providers></body>
    </html>
  );
}
