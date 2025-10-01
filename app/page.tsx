"use client"

import { useState } from "react"
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/app-sidebar"
import { DashboardHeader } from "@/components/dashboard-header"
import { BotsSection } from "@/components/dashboard/bots-section"
import { ConversationsSection } from "@/components/dashboard/conversations-section"
import { AIServicesSection } from "@/components/dashboard/ai-services-section"
import { MonitoringSection } from "@/components/dashboard/monitoring-section"
import { DashboardSection } from "@/components/dashboard/dashboard-section"
import { SettingsSection } from "@/components/dashboard/settings-section"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { MessageCircle, Bot, Zap, ArrowRight, CheckCircle, Star } from "lucide-react"

export default function Home() {
    const [activeSection, setActiveSection] = useState("welcome")

    const renderWelcomeScreen = () => (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
            <div className="max-w-6xl mx-auto">
                {/* Hero Section */}
                <div className="text-center mb-12">
                    <div className="inline-flex items-center gap-2 bg-blue-100 text-blue-800 px-4 py-2 rounded-full text-sm font-medium mb-6">
                        <Star className="w-4 h-4" />
                        WhatsApp Bot Ready to Use!
                    </div>
                    <h1 className="text-5xl font-bold text-gray-900 mb-4">
                        🤖 WhatsApp Bot
                        <span className="block text-3xl text-blue-600 mt-2">
                            Management Dashboard
                        </span>
                    </h1>
                    <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
                        Manage your WhatsApp bots with ManyChat integration and GLM-4.6 AI.
                        Send messages, monitor conversations, and automate customer support.
                    </p>
                    <div className="flex gap-4 justify-center">
                        <Button
                            size="lg"
                            className="bg-blue-600 hover:bg-blue-700"
                            onClick={() => window.location.href = '/demo'}
                        >
                            <MessageCircle className="w-5 h-5 mr-2" />
                            Try Live Demo
                            <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                        <Button
                            size="lg"
                            variant="outline"
                            onClick={() => setActiveSection("dashboard")}
                        >
                            <Bot className="w-5 h-5 mr-2" />
                            Open Dashboard
                        </Button>
                    </div>
                </div>

                {/* Features Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                    <Card className="border-0 shadow-lg">
                        <CardHeader className="text-center">
                            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                                <MessageCircle className="w-6 h-6 text-green-600" />
                            </div>
                            <CardTitle className="text-xl">WhatsApp Integration</CardTitle>
                            <CardDescription>
                                Connect with ManyChat for seamless WhatsApp messaging
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ul className="space-y-2 text-sm text-gray-600">
                                <li className="flex items-center gap-2">
                                    <CheckCircle className="w-4 h-4 text-green-500" />
                                    Send & receive messages
                                </li>
                                <li className="flex items-center gap-2">
                                    <CheckCircle className="w-4 h-4 text-green-500" />
                                    Real-time notifications
                                </li>
                                <li className="flex items-center gap-2">
                                    <CheckCircle className="w-4 h-4 text-green-500" />
                                    Message status tracking
                                </li>
                            </ul>
                        </CardContent>
                    </Card>

                    <Card className="border-0 shadow-lg">
                        <CardHeader className="text-center">
                            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                                <Bot className="w-6 h-6 text-purple-600" />
                            </div>
                            <CardTitle className="text-xl">AI-Powered Responses</CardTitle>
                            <CardDescription>
                                GLM-4.6 AI for intelligent conversation handling
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ul className="space-y-2 text-sm text-gray-600">
                                <li className="flex items-center gap-2">
                                    <CheckCircle className="w-4 h-4 text-green-500" />
                                    Smart message analysis
                                </li>
                                <li className="flex items-center gap-2">
                                    <CheckCircle className="w-4 h-4 text-green-500" />
                                    Context-aware responses
                                </li>
                                <li className="flex items-center gap-2">
                                    <CheckCircle className="w-4 h-4 text-green-500" />
                                    Multi-language support
                                </li>
                            </ul>
                        </CardContent>
                    </Card>

                    <Card className="border-0 shadow-lg">
                        <CardHeader className="text-center">
                            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                                <Zap className="w-6 h-6 text-orange-600" />
                            </div>
                            <CardTitle className="text-xl">Easy Management</CardTitle>
                            <CardDescription>
                                Intuitive dashboard for bot configuration and monitoring
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ul className="space-y-2 text-sm text-gray-600">
                                <li className="flex items-center gap-2">
                                    <CheckCircle className="w-4 h-4 text-green-500" />
                                    Visual bot management
                                </li>
                                <li className="flex items-center gap-2">
                                    <CheckCircle className="w-4 h-4 text-green-500" />
                                    Real-time analytics
                                </li>
                                <li className="flex items-center gap-2">
                                    <CheckCircle className="w-4 h-4 text-green-500" />
                                    One-click deployment
                                </li>
                            </ul>
                        </CardContent>
                    </Card>
                </div>

                {/* Quick Start */}
                <Card className="bg-gradient-to-r from-blue-600 to-purple-600 text-white border-0">
                    <CardHeader className="text-center">
                        <CardTitle className="text-2xl">Ready to Get Started?</CardTitle>
                        <CardDescription className="text-blue-100">
                            Your WhatsApp bot is configured and ready to use
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="text-center">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                            <div className="text-center">
                                <div className="text-3xl font-bold">✅</div>
                                <div className="text-sm mt-2">ManyChat Connected</div>
                            </div>
                            <div className="text-center">
                                <div className="text-3xl font-bold">✅</div>
                                <div className="text-sm mt-2">GLM-4.6 AI Ready</div>
                            </div>
                            <div className="text-center">
                                <div className="text-3xl font-bold">✅</div>
                                <div className="text-sm mt-2">Dashboard Active</div>
                            </div>
                        </div>
                        <Button
                            size="lg"
                            variant="secondary"
                            className="bg-white text-blue-600 hover:bg-gray-100"
                            onClick={() => window.location.href = '/demo'}
                        >
                            Start Testing Now
                            <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    )

    const renderActiveSection = () => {
        switch (activeSection) {
            case "welcome":
                return renderWelcomeScreen()
            case "dashboard":
                return <DashboardSection />
            case "bots":
                return <BotsSection />
            case "conversations":
                return <ConversationsSection />
            case "ai-services":
                return <AIServicesSection />
            case "monitoring":
                return <MonitoringSection />
            case "settings":
                return <SettingsSection />
            default:
                return renderWelcomeScreen()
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
