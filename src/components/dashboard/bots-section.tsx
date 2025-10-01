"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Progress } from "@/components/ui/progress"
import {
  Bot,
  Plus,
  Play,
  Pause,
  Settings,
  MessageCircle,
  Users,
  Activity,
  Wifi,
  WifiOff,
  AlertCircle,
  MoreHorizontal,
  Trash2,
  Copy,
  RefreshCw,
  BarChart3,
  Clock,
  Zap,
  Shield,
  Globe,
  Smartphone,
  CheckCircle,
  XCircle,
  Filter,
  Search,
  Download,
  Upload
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface BotInstance {
  id: string
  name: string
  status: "CREATED" | "CONNECTING" | "CONNECTED" | "DISCONNECTED" | "ERROR"
  phoneNumber?: string
  conversations: number
  messages: number
  lastActivity: string
  aiService?: string
  responseTime?: number
  uptime?: number
  errorRate?: number
  isActive?: boolean
  webhookUrl?: string
  qrCode?: string
  sessionExpiry?: string
  autoReconnect?: boolean
  rateLimit?: number
  createdAt?: string
}

interface BotMetrics {
  totalMessages: number
  avgResponseTime: number
  errorRate: number
  uptime: number
  activeConversations: number
}

export function BotsSection() {
  const [bots, setBots] = useState<BotInstance[]>([
    {
      id: "1",
      name: "Customer Service Bot",
      status: "CONNECTED",
      phoneNumber: "+1234567890",
      conversations: 45,
      messages: 234,
      lastActivity: "2 minutes ago",
      aiService: "GPT-4",
      responseTime: 1200,
      uptime: 99.5,
      errorRate: 0.2,
      isActive: true,
      webhookUrl: "https://api.example.com/webhook/bot1",
      sessionExpiry: "2024-12-31T23:59:59Z",
      autoReconnect: true,
      rateLimit: 100,
      createdAt: "2024-01-15"
    },
    {
      id: "2",
      name: "Sales Assistant",
      status: "CONNECTED",
      phoneNumber: "+0987654321",
      conversations: 32,
      messages: 156,
      lastActivity: "5 minutes ago",
      aiService: "Claude-3",
      responseTime: 980,
      uptime: 98.2,
      errorRate: 0.5,
      isActive: true,
      webhookUrl: "https://api.example.com/webhook/bot2",
      sessionExpiry: "2024-12-25T23:59:59Z",
      autoReconnect: true,
      rateLimit: 80,
      createdAt: "2024-01-20"
    },
    {
      id: "3",
      name: "Support Bot",
      status: "DISCONNECTED",
      phoneNumber: "+1122334455",
      conversations: 28,
      messages: 89,
      lastActivity: "1 hour ago",
      aiService: "GPT-3.5",
      responseTime: 1500,
      uptime: 95.8,
      errorRate: 1.2,
      isActive: false,
      webhookUrl: "https://api.example.com/webhook/bot3",
      sessionExpiry: "2024-11-30T23:59:59Z",
      autoReconnect: false,
      rateLimit: 60,
      createdAt: "2024-01-10"
    },
    {
      id: "4",
      name: "FAQ Bot",
      status: "ERROR",
      phoneNumber: "+5544332211",
      conversations: 15,
      messages: 45,
      lastActivity: "3 hours ago",
      aiService: "Gemini",
      responseTime: 0,
      uptime: 0,
      errorRate: 15.5,
      isActive: false,
      webhookUrl: "https://api.example.com/webhook/bot4",
      sessionExpiry: "2024-10-15T23:59:59Z",
      autoReconnect: true,
      rateLimit: 50,
      createdAt: "2024-01-05"
    },
    {
      id: "5",
      name: "Order Tracking Bot",
      status: "CONNECTING",
      phoneNumber: "+9988776655",
      conversations: 8,
      messages: 23,
      lastActivity: "30 minutes ago",
      aiService: "GPT-4",
      responseTime: 0,
      uptime: 0,
      errorRate: 0,
      isActive: false,
      webhookUrl: "https://api.example.com/webhook/bot5",
      sessionExpiry: "2024-12-20T23:59:59Z",
      autoReconnect: true,
      rateLimit: 70,
      createdAt: "2024-01-25"
    }
  ])

  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [selectedBot, setSelectedBot] = useState<BotInstance | null>(null)
  const [isConfigDialogOpen, setIsConfigDialogOpen] = useState(false)
  const [isMetricsDialogOpen, setIsMetricsDialogOpen] = useState(false)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [botMetrics, setBotMetrics] = useState<BotMetrics | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)

  // Simulate real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      setBots(prevBots =>
        prevBots.map(bot => {
          // Randomly update last activity for connected bots
          if (bot.status === "CONNECTED" && Math.random() > 0.7) {
            return {
              ...bot,
              lastActivity: "Just now",
              messages: bot.messages + Math.floor(Math.random() * 3)
            }
          }
          return bot
        })
      )
    }, 10000) // Update every 10 seconds

    return () => clearInterval(interval)
  }, [])

  // Enhanced functions
  const deleteBot = async (botId: string) => {
    setBots(bots.filter(bot => bot.id !== botId))
    toast.success("Bot deleted successfully")
  }

  const duplicateBot = async (bot: BotInstance) => {
    const newBot: BotInstance = {
      ...bot,
      id: Date.now().toString(),
      name: `${bot.name} (Copy)`,
      status: "CREATED",
      conversations: 0,
      messages: 0,
      lastActivity: "Never",
      isActive: false
    }
    setBots([...bots, newBot])
    toast.success("Bot duplicated successfully")
  }

  const refreshBot = async (botId: string) => {
    setBots(bots.map(bot =>
      bot.id === botId
        ? { ...bot, status: "CONNECTING" }
        : bot
    ))

    // Simulate connection process
    setTimeout(() => {
      setBots(prevBots => prevBots.map(bot =>
        bot.id === botId
          ? { ...bot, status: Math.random() > 0.2 ? "CONNECTED" : "ERROR" }
          : bot
      ))
      toast.success("Bot refreshed successfully")
    }, 2000)
  }

  const exportBotConfig = (bot: BotInstance) => {
    const config = {
      name: bot.name,
      phoneNumber: bot.phoneNumber,
      aiService: bot.aiService,
      webhookUrl: bot.webhookUrl,
      autoReconnect: bot.autoReconnect,
      rateLimit: bot.rateLimit
    }

    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${bot.name.toLowerCase().replace(/\s+/g, '-')}-config.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    toast.success("Configuration exported successfully")
  }

  const fetchBotMetrics = async (botId: string) => {
    // Simulate API call
    const metrics: BotMetrics = {
      totalMessages: Math.floor(Math.random() * 1000),
      avgResponseTime: Math.floor(Math.random() * 2000),
      errorRate: Math.random() * 5,
      uptime: 95 + Math.random() * 5,
      activeConversations: Math.floor(Math.random() * 50)
    }
    setBotMetrics(metrics)
  }

  const toggleBotStatus = async (botId: string) => {
    setBots(bots.map(bot => {
      if (bot.id === botId) {
        const newStatus = bot.isActive ? "DISCONNECTED" : "CONNECTING"
        return { ...bot, status: newStatus, isActive: !bot.isActive }
      }
      return bot
    }))

    // Simulate connection/disconnection
    if (bots.find(b => b.id === botId)?.isActive) {
      toast.success("Bot disconnected successfully")
    } else {
      setTimeout(() => {
        setBots(prevBots => prevBots.map(bot =>
          bot.id === botId
            ? { ...bot, status: "CONNECTED", isActive: true }
            : bot
        ))
        toast.success("Bot connected successfully")
      }, 1500)
    }
  }

  const filteredBots = bots.filter(bot => {
    const matchesSearch = bot.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      bot.phoneNumber?.includes(searchQuery)
    const matchesStatus = statusFilter === "all" || bot.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const getStatusColor = (status: string) => {
    switch (status) {
      case "CONNECTED":
        return "bg-green-500"
      case "CONNECTING":
        return "bg-yellow-500"
      case "DISCONNECTED":
        return "bg-gray-500"
      case "ERROR":
        return "bg-red-500"
      default:
        return "bg-gray-500"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "CONNECTED":
        return <CheckCircle className="h-4 w-4" />
      case "CONNECTING":
        return <RefreshCw className="h-4 w-4 animate-spin" />
      case "DISCONNECTED":
        return <WifiOff className="h-4 w-4" />
      case "ERROR":
        return <XCircle className="h-4 w-4" />
      default:
        return <AlertCircle className="h-4 w-4" />
    }
  }

  const handleRefreshAll = async () => {
    setIsRefreshing(true)
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000))
    setIsRefreshing(false)
    toast.success("All bots refreshed successfully")
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Bots Management</h1>
          <p className="text-muted-foreground">Manage and monitor your WhatsApp bots</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefreshAll}
            disabled={isRefreshing}
          >
            <RefreshCw className={cn("h-4 w-4 mr-2", isRefreshing && "animate-spin")} />
            Refresh All
          </Button>
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Create Bot
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Create New Bot</DialogTitle>
                <DialogDescription>
                  Configure a new WhatsApp bot for your business
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="name" className="text-right">
                    Name
                  </Label>
                  <Input id="name" placeholder="Bot name" className="col-span-3" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="phone" className="text-right">
                    Phone
                  </Label>
                  <Input id="phone" placeholder="+1234567890" className="col-span-3" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="ai" className="text-right">
                    AI Service
                  </Label>
                  <Select>
                    <SelectTrigger className="col-span-3">
                      <SelectValue placeholder="Select AI service" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gpt4">GPT-4</SelectItem>
                      <SelectItem value="claude">Claude-3</SelectItem>
                      <SelectItem value="gemini">Gemini</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex justify-end">
                <Button type="submit">Create Bot</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Bots</CardTitle>
            <Bot className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{bots.length}</div>
            <p className="text-xs text-muted-foreground">
              {bots.filter(b => b.isActive).length} active
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Messages</CardTitle>
            <MessageCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {bots.reduce((acc, bot) => acc + bot.messages, 0).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              Last 24 hours
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Conversations</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {bots.reduce((acc, bot) => acc + bot.conversations, 0)}
            </div>
            <p className="text-xs text-muted-foreground">
              Across all bots
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Response Time</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Math.round(bots.reduce((acc, bot) => acc + (bot.responseTime || 0), 0) / bots.filter(b => b.responseTime).length)}ms
            </div>
            <p className="text-xs text-muted-foreground">
              Across active bots
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search bots..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="CONNECTED">Connected</SelectItem>
            <SelectItem value="CONNECTING">Connecting</SelectItem>
            <SelectItem value="DISCONNECTED">Disconnected</SelectItem>
            <SelectItem value="ERROR">Error</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Bots Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredBots.map((bot) => (
          <Card key={bot.id} className="relative">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={cn("w-2 h-2 rounded-full", getStatusColor(bot.status))} />
                  <CardTitle className="text-lg">{bot.name}</CardTitle>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                    <DropdownMenuItem onClick={() => {
                      setSelectedBot(bot)
                      setIsConfigDialogOpen(true)
                    }}>
                      <Settings className="h-4 w-4 mr-2" />
                      Configure
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => {
                      setSelectedBot(bot)
                      fetchBotMetrics(bot.id)
                      setIsMetricsDialogOpen(true)
                    }}>
                      <BarChart3 className="h-4 w-4 mr-2" />
                      View Metrics
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => refreshBot(bot.id)}>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Refresh
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => duplicateBot(bot)}>
                      <Copy className="h-4 w-4 mr-2" />
                      Duplicate
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => exportBotConfig(bot)}>
                      <Download className="h-4 w-4 mr-2" />
                      Export Config
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => toggleBotStatus(bot.id)}
                      className={bot.isActive ? "text-red-600" : "text-green-600"}
                    >
                      {bot.isActive ? (
                        <>
                          <Pause className="h-4 w-4 mr-2" />
                          Stop Bot
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4 mr-2" />
                          Start Bot
                        </>
                      )}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => deleteBot(bot.id)}
                      className="text-red-600"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                {getStatusIcon(bot.status)}
                <span>{bot.status}</span>
                <span>•</span>
                <span>{bot.lastActivity}</span>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Phone</span>
                  <span>{bot.phoneNumber}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">AI Service</span>
                  <Badge variant="secondary">{bot.aiService}</Badge>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Conversations</span>
                    <p className="font-medium">{bot.conversations}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Messages</span>
                    <p className="font-medium">{bot.messages}</p>
                  </div>
                </div>
                {bot.isActive && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span>Response Time</span>
                      <span>{bot.responseTime}ms</span>
                    </div>
                    <Progress value={100 - (bot.errorRate || 0)} className="h-1" />
                    <div className="flex justify-between text-xs">
                      <span>Uptime</span>
                      <span>{bot.uptime}%</span>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Configuration Dialog */}
      <Dialog open={isConfigDialogOpen} onOpenChange={setIsConfigDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Configure Bot</DialogTitle>
            <DialogDescription>
              Update settings for {selectedBot?.name}
            </DialogDescription>
          </DialogHeader>
          {selectedBot && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="config-name" className="text-right">
                  Name
                </Label>
                <Input
                  id="config-name"
                  value={selectedBot.name}
                  onChange={(e) => {
                    const updatedBots = bots.map(bot =>
                      bot.id === selectedBot.id
                        ? { ...bot, name: e.target.value }
                        : bot
                    )
                    setBots(updatedBots)
                    setSelectedBot({ ...selectedBot, name: e.target.value })
                  }}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="config-phone" className="text-right">
                  Phone
                </Label>
                <Input
                  id="config-phone"
                  value={selectedBot.phoneNumber}
                  onChange={(e) => {
                    const updatedBots = bots.map(bot =>
                      bot.id === selectedBot.id
                        ? { ...bot, phoneNumber: e.target.value }
                        : bot
                    )
                    setBots(updatedBots)
                    setSelectedBot({ ...selectedBot, phoneNumber: e.target.value })
                  }}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="config-webhook" className="text-right">
                  Webhook URL
                </Label>
                <Input
                  id="config-webhook"
                  value={selectedBot.webhookUrl}
                  onChange={(e) => {
                    const updatedBots = bots.map(bot =>
                      bot.id === selectedBot.id
                        ? { ...bot, webhookUrl: e.target.value }
                        : bot
                    )
                    setBots(updatedBots)
                    setSelectedBot({ ...selectedBot, webhookUrl: e.target.value })
                  }}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="config-rate" className="text-right">
                  Rate Limit
                </Label>
                <Input
                  id="config-rate"
                  type="number"
                  value={selectedBot.rateLimit}
                  onChange={(e) => {
                    const updatedBots = bots.map(bot =>
                      bot.id === selectedBot.id
                        ? { ...bot, rateLimit: parseInt(e.target.value) || 0 }
                        : bot
                    )
                    setBots(updatedBots)
                    setSelectedBot({ ...selectedBot, rateLimit: parseInt(e.target.value) || 0 })
                  }}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="config-reconnect" className="text-right">
                  Auto Reconnect
                </Label>
                <div className="col-span-3 flex items-center space-x-2">
                  <Switch
                    id="config-reconnect"
                    checked={selectedBot.autoReconnect}
                    onCheckedChange={(checked) => {
                      const updatedBots = bots.map(bot =>
                        bot.id === selectedBot.id
                          ? { ...bot, autoReconnect: checked }
                          : bot
                      )
                      setBots(updatedBots)
                      setSelectedBot({ ...selectedBot, autoReconnect: checked })
                    }}
                  />
                  <Label htmlFor="config-reconnect">Enable automatic reconnection</Label>
                </div>
              </div>
            </div>
          )}
          <div className="flex justify-end">
            <Button onClick={() => setIsConfigDialogOpen(false)}>
              Save Changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Metrics Dialog */}
      <Dialog open={isMetricsDialogOpen} onOpenChange={setIsMetricsDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Bot Metrics</DialogTitle>
            <DialogDescription>
              Performance metrics for {selectedBot?.name}
            </DialogDescription>
          </DialogHeader>
          {botMetrics && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Total Messages</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{botMetrics.totalMessages}</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Avg Response Time</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{botMetrics.avgResponseTime}ms</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Error Rate</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{botMetrics.errorRate.toFixed(1)}%</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Uptime</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{botMetrics.uptime.toFixed(1)}%</div>
                  </CardContent>
                </Card>
              </div>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Active Conversations</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{botMetrics.activeConversations}</div>
                </CardContent>
              </Card>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}