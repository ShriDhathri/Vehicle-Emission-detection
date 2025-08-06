import { SiteHeader } from "@/components/layout/site-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ContactForm } from "@/components/contact-form";
import Link from "next/link";
import { Github, Twitter, Mail } from "lucide-react";

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="w-full py-12 md:py-24 lg:py-32">
          <div className="container px-4 md:px-6">
            <div className="grid gap-10 lg:grid-cols-2">
              <div className="space-y-4">
                <h1 className="text-4xl font-bold tracking-tighter sm:text-5xl md:text-6xl font-headline">
                  Get in Touch
                </h1>
                <p className="max-w-[600px] text-muted-foreground md:text-xl">
                  Have a question, feedback, or need support? We'd love to hear from you. Fill out the form or reach out through our social channels.
                </p>
                <div className="flex items-center gap-4 pt-4">
                    <Link href="#" aria-label="Twitter">
                        <Twitter className="h-6 w-6 text-muted-foreground hover:text-primary transition-colors"/>
                    </Link>
                    <Link href="#" aria-label="GitHub">
                        <Github className="h-6 w-6 text-muted-foreground hover:text-primary transition-colors"/>
                    </Link>
                    <Link href="#" aria-label="Email">
                        <Mail className="h-6 w-6 text-muted-foreground hover:text-primary transition-colors"/>
                    </Link>
                </div>
              </div>
              <div>
                <Card>
                  <CardHeader>
                    <CardTitle>Contact Us</CardTitle>
                    <CardDescription>
                      Please fill out the form below and we will get back to you as soon as possible.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ContactForm />
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="flex flex-col gap-2 sm:flex-row py-6 w-full shrink-0 items-center px-4 md:px-6 border-t">
        <p className="text-xs text-muted-foreground">&copy; 2024 EcoTrack. All rights reserved.</p>
        <nav className="sm:ml-auto flex gap-4 sm:gap-6">
          <Link href="/about" className="text-xs hover:underline underline-offset-4">About</Link>
          <Link href="/dashboard" className="text-xs hover:underline underline-offset-4">Dashboard</Link>
        </nav>
      </footer>
    </div>
  );
}
