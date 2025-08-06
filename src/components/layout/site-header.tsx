import Link from "next/link"
import { Leaf } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ThemeToggle } from "./theme-toggle"

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 max-w-screen-2xl items-center">
        <nav className="flex items-center gap-6 text-sm">
          <Link href="/" className="flex items-center gap-2 font-bold">
            <Leaf className="h-6 w-6 text-primary" />
            <span className="font-headline">EcoTrack</span>
          </Link>
          <Link
            href="/about"
            className="transition-colors hover:text-foreground/80 text-foreground/60 hidden sm:block"
          >
            About
          </Link>
          <Link
            href="/contact"
            className="transition-colors hover:text-foreground/80 text-foreground/60 hidden sm:block"
          >
            Contact
          </Link>
           <Link
            href="/dashboard"
            className="transition-colors hover:text-foreground/80 text-foreground/60 hidden sm:block"
          >
            Dashboard
          </Link>
        </nav>
        <div className="flex flex-1 items-center justify-end gap-2">
            <Button asChild variant="ghost">
                <Link href="/login">Login</Link>
            </Button>
            <Button asChild>
                <Link href="/signup">Sign Up</Link>
            </Button>
            <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
