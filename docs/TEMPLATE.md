# Plantilla base: pasos de creación

Next.js + Tailwind + shadcn/ui (Base UI, Luma).

## 1. Crear la app

```bash
npx create-next-app@latest my-app --yes --src-dir
cd my-app
```

## 2. Script `typecheck`

```bash
npm pkg set scripts.typecheck="tsc --noEmit"
```

## 3. Prettier + plugin de Tailwind

```bash
npm install -D prettier prettier-plugin-tailwindcss
echo '{ "plugins": ["prettier-plugin-tailwindcss"] }' > .prettierrc
npm pkg set scripts.format="prettier --write ."
```

## 4. shadcn/ui

```bash
npx shadcn@latest init
```

Opciones: **Base UI**, **Luma**.

## 5. `src/app/layout.tsx`

Quitar Geist Sans (no se usa). Reemplazar el archivo por:

```tsx
import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Project Name",
  description: "Project description",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={cn("h-full antialiased", inter.variable, geistMono.variable)}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
```

## 6. `src/app/page.tsx`

Reemplazar el archivo por:

```tsx
export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center">
      <h1 className="text-2xl font-semibold tracking-tight">Project Name</h1>
    </main>
  );
}
```

## 7. Borrar `public`

```bash
rm -rf public
```

## 8. Comprobar

```bash
npm run typecheck
npm run format
npm run lint
npm run dev
```
