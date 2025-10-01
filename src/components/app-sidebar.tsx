"use client"

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Bot,
  MessageSquare,
  Brain,
  BarChart3,
  Settings,
  Home,
  LogOut,
  User,
  Bell,
  Shield,
  Database,
  HelpCircle,
  AlertTriangle,
  Clock,
  Activity,
  CheckCircle,
  XCircle
} from "lucide-react"
import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"

interface AppSidebarProps {
  activeSection: string
  setActiveSection: (section: string) => void
}

interface ActiveSession {
  id: string
  device: string
  browser: string
  location: string
  ip: string
  lastActivity: string
  isCurrent: boolean
}

export function AppSidebar({ activeSection, setActiveSection }: AppSidebarProps) {
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false)
  const [notifications, setNotifications] = useState(true)
  const [darkMode, setDarkMode] = useState(false)
  const [autoSave, setAutoSave] = useState(true)
  const [apiTimeout, setApiTimeout] = useState("30")
  const [logLevel, setLogLevel] = useState("info")
  const [webhookUrl, setWebhookUrl] = useState("")
  const [encryptionKey, setEncryptionKey] = useState("")
  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>([
    {
      id: "1",
      device: "Desktop",
      browser: "Chrome",
      location: "Kuala Lumpur, Malaysia",
      ip: "192.168.1.100",
      lastActivity: "2 minutes ago",
      isCurrent: true
    },
    {
      id: "2",
      device: "Mobile",
      browser: "Safari",
      location: "Kuala Lumpur, Malaysia",
      ip: "192.168.1.101",
      lastActivity: "1 hour ago",
      isCurrent: false
    },
    {
      id: "3",
      device: "Tablet",
      browser: "Firefox",
      location: "Penang, Malaysia",
      ip: "192.168.1.102",
      lastActivity: "3 hours ago",
      isCurrent: false
    }
  ])

  const navItems = [
    {
      title: "Welcome",
      icon: Home,
      section: "welcome",
      description: "Get started with your bot"
    },
    {
      title: "Live Demo",
      icon: MessageSquare,
      section: "demo",
      description: "Test your bot interactively",
      isExternal: true,
      href: "/demo"
    },
    {
      title: "Dashboard",
      icon: BarChart3,
      section: "dashboard",
      description: "Bot management overview"
    },
    {
      title: "Bots",
      icon: Bot,
      section: "bots",
      description: "Manage WhatsApp bot instances"
    },
    {
      title: "Conversations",
      icon: MessageSquare,
      section: "conversations",
      description: "Monitor conversations"
    },
    {
      title: "AI Services",
      icon: Brain,
      section: "ai-services",
      description: "Configure AI integrations"
    },
    {
      title: "Monitoring",
      icon: BarChart3,
      section: "monitoring",
      description: "System performance & logs"
    }
  ]

  const handleLogout = () => {
    // Clear auth tokens
    localStorage.removeItem("auth-token")
    localStorage.removeItem("user-session")

    // Clear any sensitive data
    localStorage.removeItem("user-settings")

    // Show success message
    toast.success("Logged out successfully")

    // Close dialog
    setLogoutDialogOpen(false)

    // Redirect to login page
    setTimeout(() => {
      window.location.href = "/login"
    }, 1000)
  }

  const handleLogoutAllSessions = () => {
    // Clear all sessions from server (in real app)
    // For now, just clear local storage
    localStorage.removeItem("auth-token")
    localStorage.removeItem("user-session")
    localStorage.removeItem("user-settings")

    // Show success message
    toast.success("Logged out from all devices successfully")

    // Close dialog
    setLogoutDialogOpen(false)

    // Redirect to login page
    setTimeout(() => {
      window.location.href = "/login"
    }, 1000)
  }

  const handleRevokeSession = (sessionId: string) => {
    // Revoke specific session from server (in real app)
    setActiveSessions(prev => prev.filter(session => session.id !== sessionId))
    toast.success("Session revoked successfully")
  }

  const saveSettings = () => {
    // Save settings to localStorage or API
    localStorage.setItem("bot-settings", JSON.stringify({
      notifications,
      darkMode,
      autoSave,
      apiTimeout,
      logLevel,
      webhookUrl,
      encryptionKey
    }))
    toast.success("Settings saved successfully")
    setSettingsOpen(false)
  }

  return (
    <div className="flex flex-col h-full w-64 bg-background border-r">
      <div className="p-4">
        <h2 className="text-lg font-semibold">WhatsApp Bot</h2>
        <p className="text-xs text-muted-foreground">Management Dashboard</p>
      </div>

      <ScrollArea className="flex-1 px-3">
        <div className="space-y-1 py-2">
          {navItems.map((item) => (
            <Button
              key={item.section}
              variant={activeSection === item.section ? "default" : "ghost"}
              className="w-full justify-start"
              onClick={() => {
                if (item.isExternal && item.href) {
                  window.location.href = item.href;
                } else {
                  setActiveSection(item.section);
                }
              }}
            >
              <item.icon className="mr-2 h-4 w-4" />
              {item.title}
            </Button>
          ))}
        </div>
      </ScrollArea>

      <div className="mt-8 pt-4 border-t">
        <div className="space-y-1">
          <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
            <DialogTrigger asChild>
              <Button variant="ghost" className="w-full justify-start">
                <Settings className="mr-2 h-4 w-4" />
                Settings
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>Settings</DialogTitle>
                <DialogDescription>
                  Configure your WhatsApp Bot dashboard preferences
                </DialogDescription>
              </DialogHeader>
              <Tabs defaultValue="general" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="general">General</TabsTrigger>
                  <TabsTrigger value="security">Security</TabsTrigger>
                  <TabsTrigger value="api">API</TabsTrigger>
                </TabsList>
                <TabsContent value="general" className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="notifications">Notifications</Label>
                      <Switch
                        id="notifications"
                        checked={notifications}
                        onCheckedChange={setNotifications}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="dark-mode">Dark Mode</Label>
                      <Switch
                        id="dark-mode"
                        checked={darkMode}
                        onCheckedChange={setDarkMode}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="auto-save">Auto Save</Label>
                      <Switch
                        id="auto-save"
                        checked={autoSave}
                        onCheckedChange={setAutoSave}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="log-level">Log Level</Label>
                      <Select value={logLevel} onValueChange={setLogLevel}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="debug">Debug</SelectItem>
                          <SelectItem value="info">Info</SelectItem>
                          <SelectItem value="warn">Warning</SelectItem>
                          <SelectItem value="error">Error</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </TabsContent>
                <TabsContent value="security" className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="encryption-key">Encryption Key</Label>
                    <Textarea
                      id="encryption-key"
                      placeholder="Enter your encryption key"
                      value={encryptionKey}
                      onChange={(e) => setEncryptionKey(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="webhook-url">Webhook URL</Label>
                    <Input
                      id="webhook-url"
                      placeholder="https://your-domain.com/api/webhook"
                      value={webhookUrl}
                      onChange={(e) => setWebhookUrl(e.target.value)}
                    />
                  </div>
                </TabsContent>
                <TabsContent value="api" className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="api-timeout">API Timeout (seconds)</Label>
                    <Input
                      id="api-timeout"
                      type="number"
                      value={apiTimeout}
                      onChange={(e) => setApiTimeout(e.target.value)}
                    />
                  </div>
                </TabsContent>
              </Tabs>
              <DialogFooter>
                <Button variant="outline" onClick={() => setSettingsOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={saveSettings}>
                  Save Changes
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={logoutDialogOpen} onOpenChange={setLogoutDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="ghost" className="w-full justify-start">
                <LogOut className="mr-2 h-4 w-4" />
                Logout
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Confirm Logout</DialogTitle>
                <DialogDescription>
                  Are you sure you want to logout? You can choose to logout from this device only or from all devices.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <h4 className="text-sm font-medium">Active Sessions</h4>
                  <div className="space-y-2">
                    {activeSessions.map((session) => (
                      <div key={session.id} className="flex items-center justify-between p-2 border rounded">
                        <div className="flex items-center space-x-2">
                          <div className="w-2 h-2 rounded-full bg-green-500"></div>
                          <div>
                            <p className="text-sm font-medium">{session.device}</p>
                            <p className="text-xs text-muted-foreground">{session.browser} • {session.location}</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          {session.isCurrent && (
                            <Badge variant="outline" className="text-xs">Current</Badge>
                          )}
                          <p className="text-xs text-muted-foreground">{session.lastActivity}</p>
                          {!session.isCurrent && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRevokeSession(session.id)}
                            >
                              <XCircle className="h-3 w-3" />
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setLogoutDialogOpen(false)}>
                  Cancel
                </Button>
                <Button variant="outline" onClick={handleLogoutAllSessions}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Logout All Devices
                </Button>
                <Button onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Logout This Device
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </div>
  )
}