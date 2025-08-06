import { SiteHeader } from "@/components/layout/site-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Cpu, Satellite, BarChart2, ShieldCheck, Leaf } from "lucide-react";
import Link from "next/link";

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="w-full py-12 md:py-24 lg:py-32 bg-secondary">
          <div className="container px-4 md:px-6">
            <div className="flex flex-col items-center space-y-4 text-center">
              <h1 className="text-4xl font-bold tracking-tighter sm:text-5xl md:text-6xl font-headline">
                About EcoTrack
              </h1>
              <p className="max-w-[800px] text-muted-foreground md:text-xl">
                EcoTrack is an IoT-based vehicle emission monitoring system designed to promote environmental awareness and help vehicle owners ensure their emissions are within safe limits.
              </p>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="w-full py-12 md:py-24 lg:py-32">
          <div className="container px-4 md:px-6">
            <div className="flex flex-col items-center justify-center space-y-4 text-center">
              <div className="space-y-2">
                <div className="inline-block rounded-lg bg-muted px-3 py-1 text-sm">How It Works</div>
                <h2 className="text-3xl font-bold tracking-tighter sm:text-5xl font-headline">A Simple, Powerful Process</h2>
              </div>
            </div>
            <div className="mx-auto grid max-w-5xl items-center gap-6 py-12 lg:grid-cols-3 lg:gap-12">
              <ProcessStep 
                icon={<Cpu className="h-10 w-10 text-primary"/>}
                title="1. Data Collection"
                description="An Arduino-based device installed in the vehicle collects real-time emission data like CO2, temperature, and other gas levels."
              />
              <ProcessStep 
                icon={<Satellite className="h-10 w-10 text-primary"/>}
                title="2. Data Transmission"
                description="The collected data is sent to the ThingSpeak API, a cloud platform for IoT data, ensuring secure and reliable data transfer."
              />
              <ProcessStep 
                icon={<BarChart2 className="h-10 w-10 text-primary"/>}
                title="3. Data Visualization"
                description="Our web application fetches the data from ThingSpeak and displays it on your dashboard with easy-to-understand charts and indicators."
              />
            </div>
          </div>
        </section>

         <section id="benefits" className="w-full py-12 md:py-24 lg:py-32 bg-secondary">
          <div className="container grid items-center justify-center gap-4 px-4 text-center md:px-6">
            <div className="space-y-3">
              <h2 className="text-3xl font-bold tracking-tighter md:text-4xl/tight font-headline">The Benefits of Using EcoTrack</h2>
              <p className="mx-auto max-w-[600px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                By monitoring your vehicle's emissions, you contribute to a healthier planet and can even save on maintenance costs.
              </p>
            </div>
            <div className="mx-auto grid max-w-5xl items-start gap-8 sm:grid-cols-2 md:gap-12 lg:grid-cols-3 mt-8">
                <BenefitItem 
                    icon={<Leaf className="h-8 w-8 text-green-500" />}
                    title="Eco-Awareness"
                    description="Gain a deeper understanding of your vehicle's environmental impact and make informed decisions."
                />
                <BenefitItem 
                    icon={<ShieldCheck className="h-8 w-8 text-blue-500" />}
                    title="Pollution Control"
                    description="Help reduce air pollution by ensuring your vehicle meets emission standards."
                />
                <BenefitItem 
                    icon={<BarChart2 className="h-8 w-8 text-purple-500" />}
                    title="Preventive Maintenance"
                    description="Unusual emission levels can indicate engine problems. Early detection can save you from costly repairs."
                />
            </div>
          </div>
        </section>

      </main>
      <footer className="flex flex-col gap-2 sm:flex-row py-6 w-full shrink-0 items-center px-4 md:px-6 border-t">
        <p className="text-xs text-muted-foreground">&copy; 2024 EcoTrack. All rights reserved.</p>
        <nav className="sm:ml-auto flex gap-4 sm:gap-6">
          <Link href="/contact" className="text-xs hover:underline underline-offset-4">Contact</Link>
          <Link href="/dashboard" className="text-xs hover:underline underline-offset-4">Dashboard</Link>
        </nav>
      </footer>
    </div>
  );
}

function ProcessStep({icon, title, description} : {icon: React.ReactNode, title: string, description: string}) {
    return (
        <div className="flex flex-col items-center justify-center space-y-4">
            {icon}
            <div className="space-y-2 text-center">
                <h3 className="text-xl font-bold font-headline">{title}</h3>
                <p className="text-muted-foreground">{description}</p>
            </div>
        </div>
    );
}

function BenefitItem({icon, title, description} : {icon: React.ReactNode, title: string, description: string}) {
    return (
        <div className="grid gap-1">
            <div className="flex justify-center">{icon}</div>
            <h3 className="text-lg font-bold font-headline">{title}</h3>
            <p className="text-sm text-muted-foreground">{description}</p>
        </div>
    )
}
