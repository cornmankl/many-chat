"use client"

import { useState } from "react"
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/app-sidebar"
import { DashboardHeader } from "@/components/dashboard-header"
import { BotsSection } from "@/components/dashboard/bots-section"
import { ConversationsSection } from "@/components/dashboard/conversations-section"
import { AIServicesSection } from "@/components/dashboard/ai-services-section"
import { MonitoringSection } from "@/components/dashboard/monitoring-section"

export default function Home() {
  const [activeSection, setActiveSection] = useState("dashboard")

  const renderActiveSection = () => {
    switch (activeSection) {
      case "dashboard":
        return <BotsSection />
      case "bots":
        return <BotsSection />
      case "conversations":
        return <ConversationsSection />
      case "ai-services":
        return <AIServicesSection />
      case "monitoring":
        return <MonitoringSection />
      default:
        return <BotsSection />
    }
  }

  return (
    <SidebarProvider>
      <div className="flex h-screen w-full">
        <AppSidebar activeSection={activeSection} setActiveSection={setActiveSection} />
        <SidebarInset className="flex-1">
          <div className="flex flex-col h-full">
            <DashboardHeader activeSection={activeSection} />
            <main className="flex-1 p-6 overflow-auto">
              {renderActiveSection()}
            </main>
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  )
}