import { SiteHeader } from "@/components/layout/site-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Gauge, Leaf, LineChart } from "lucide-react";
import Link from "next/link";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="w-full py-12 md:py-24 lg:py-32 xl:py-48 bg-background">
          <div className="container px-4 md:px-6">
            <div className="grid gap-6 lg:grid-cols-[1fr_400px] lg:gap-12 xl:grid-cols-[1fr_600px]">
              <div className="flex flex-col justify-center space-y-4">
                <div className="space-y-2">
                  <h1 className="font-headline text-4xl font-bold tracking-tighter sm:text-5xl xl:text-6xl/none">
                    Monitor Your Vehicle's Emissions in Real-Time
                  </h1>
                  <p className="max-w-[600px] text-muted-foreground md:text-xl">
                    EcoTrack provides a seamless IoT solution to track CO2, temperature, and other critical emission data, helping you stay eco-friendly and compliant.
                  </p>
                </div>
                <div className="flex flex-col gap-2 min-[400px]:flex-row">
                  <Button asChild size="lg">
                    <Link href="/signup">Get Started</Link>
                  </Button>
                  <Button asChild variant="outline" size="lg">
                    <Link href="/about">Learn More</Link>
                  </Button>
                </div>
              </div>
              <div className="flex items-center justify-center">
                 <div className="w-full max-w-md p-6 bg-card rounded-xl shadow-lg">
                    <div className="flex justify-between items-start mb-4">
                        <h2 className="text-2xl font-bold font-headline text-primary">Live Dashboard</h2>
                        <span className="text-xs font-mono text-green-400 animate-pulse">● LIVE</span>
                    </div>
                    <div className="space-y-4">
                        <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                            <div className="flex items-center gap-3">
                                <Gauge className="w-6 h-6 text-primary" />
                                <span className="font-medium">CO2 Levels</span>
                            </div>
                            <span className="font-mono text-lg font-semibold">412 ppm</span>
                        </div>
                         <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                            <div className="flex items-center gap-3">
                                <LineChart className="w-6 h-6 text-accent" />
                                <span className="font-medium">Emission Status</span>
                            </div>
                            <span className="font-semibold text-green-400">SAFE</span>
                        </div>
                    </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="w-full py-12 md:py-24 lg:py-32 bg-secondary">
          <div className="container px-4 md:px-6">
            <div className="flex flex-col items-center justify-center space-y-4 text-center">
              <div className="space-y-2">
                <div className="inline-block rounded-lg bg-muted px-3 py-1 text-sm">Key Features</div>
                <h2 className="text-3xl font-bold tracking-tighter sm:text-5xl font-headline">Why Choose EcoTrack?</h2>
                <p className="max-w-[900px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                  Our platform is built with cutting-edge technology to provide you with accurate, real-time data and actionable insights about your vehicle's environmental impact.
                </p>
              </div>
            </div>
            <div className="mx-auto grid max-w-5xl items-start gap-8 sm:grid-cols-2 md:gap-12 lg:grid-cols-3 mt-12">
              <FeatureCard 
                icon={<Gauge className="h-8 w-8 text-primary" />} 
                title="Real-Time Monitoring"
                description="Get live data on CO2, temperature, and gas levels directly from your vehicle."
              />
              <FeatureCard 
                icon={<LineChart className="h-8 w-8 text-primary" />} 
                title="Data Visualization"
                description="Interactive charts help you understand emission trends and vehicle performance over time."
              />
               <FeatureCard 
                icon={<Leaf className="h-8 w-8 text-primary" />} 
                title="Eco-Awareness"
                description="Promote environmental responsibility by keeping your vehicle's emissions in check."
              />
            </div>
          </div>
        </section>

      </main>
      <footer className="flex flex-col gap-2 sm:flex-row py-6 w-full shrink-0 items-center px-4 md:px-6 border-t">
        <p className="text-xs text-muted-foreground">&copy; 2024 EcoTrack. All rights reserved.</p>
        <nav className="sm:ml-auto flex gap-4 sm:gap-6">
          <Link href="/about" className="text-xs hover:underline underline-offset-4">
            About
          </Link>
          <Link href="/contact" className="text-xs hover:underline underline-offset-4">
            Contact
          </Link>
        </nav>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
  return (
    <div className="grid gap-1 text-center md:text-left md:grid-cols-[auto_1fr] md:gap-4 items-center">
      <div className="flex justify-center">{icon}</div>
      <div className="grid gap-1">
        <h3 className="text-lg font-bold font-headline">{title}</h3>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
    </div>
  )
}