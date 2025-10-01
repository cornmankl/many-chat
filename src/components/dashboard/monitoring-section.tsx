"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import {
  BarChart3,
  Activity,
  AlertTriangle,
  CheckCircle,
  Clock,
  Zap,
  Database,
  Globe,
  Wifi,
  Server,
  RefreshCw,
  Download,
  Filter,
  Brain,
  TrendingUp,
  TrendingDown,
  Minus,
  Cpu,
  HardDrive,
  Network,
  Users,
  MessageSquare,
  Bot,
  AlertCircle,
  XCircle,
  MoreVertical,
  Eye,
  Trash2,
  Search,
  Calendar,
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  Settings,
  Bell,
  BellOff,
  Monitor,
  Smartphone,
  Tablet,
  Laptop,
  Terminal,
  Code,
  FileText,
  Archive,
  DownloadCloud,
  UploadCloud,
  Shield,
  ShieldOff,
  Lock,
  Unlock,
  Key,
  ZapOff,
  WifiOff,
  Battery,
  BatteryLow,
  BatteryFull,
  Thermometer,
  ThermometerSun,
  ThermometerSnowflake,
  Gauge,
  TachometerAlt,
  Timer,
  TimerOff,
  TimerReset,
  Hourglass,
  HourglassEmpty,
  HourglassHalf,
  HourglassFull,
  Stopwatch,
  StopwatchOff,
  MapPin,
  Map,
  Navigation,
  Compass,
  Globe2,
  GlobeAmericas,
  GlobeEuropeAfrica,
  GlobeAsiaAustralia,
  GlobeStand,
  GlobeX,
  GlobeLock,
  GlobeUnlock,
  GlobeAlert,
  GlobeCheck,
  GlobeCross,
  GlobePlus,
  GlobeMinus,
  GlobeSlash,
  GlobeSparkle,
  GlobeWaves,
  GlobeGrid,
  GlobeMeridian,
  GlobeParallel,
  GlobeTilt,
  GlobeRotate,
  GlobeZoom,
  GlobePan,
  GlobeFocus,
  GlobeCenter,
  GlobeExpand,
  GlobeShrink,
  GlobeFlip,
  GlobeSpin,
  GlobeBounce,
  GlobePulse,
  GlobeWave,
  GlobeShake,
  GlobeTremble,
  GlobeVibrate,
  GlobeOscillate,
  GlobeRotateLeft,
  GlobeRotateRight,
  GlobeTiltLeft,
  GlobeTiltRight,
  GlobePanLeft,
  GlobePanRight,
  GlobePanUp,
  GlobePanDown,
  GlobeZoomIn,
  GlobeZoomOut,
  GlobeFocusIn,
  GlobeFocusOut,
  GlobeExpandIn,
  GlobeExpandOut,
  GlobeShrinkIn,
  GlobeShrinkOut,
  GlobeFlipHorizontal,
  GlobeFlipVertical,
  GlobeSpinClockwise,
  GlobeSpinCounterClockwise,
  GlobeBounceUp,
  GlobeBounceDown,
  GlobeBounceLeft,
  GlobeBounceRight,
  GlobePulseFast,
  GlobePulseSlow,
  GlobeWaveFast,
  GlobeWaveSlow,
  GlobeShakeFast,
  GlobeShakeSlow,
  GlobeTrembleFast,
  GlobeTrembleSlow,
  GlobeVibrateFast,
  GlobeVibrateSlow,
  GlobeOscillateFast,
  GlobeOscillateSlow,
  GlobeRotateLeftFast,
  GlobeRotateRightFast,
  GlobeTiltLeftFast,
  GlobeTiltRightFast,
  GlobePanLeftFast,
  GlobePanRightFast,
  GlobePanUpFast,
  GlobePanDownFast,
  GlobeZoomInFast,
  GlobeZoomOutFast,
  GlobeFocusInFast,
  GlobeFocusOutFast,
  GlobeExpandInFast,
  GlobeExpandOutFast,
  GlobeShrinkInFast,
  GlobeShrinkOutFast,
  GlobeFlipHorizontalFast,
  GlobeFlipVerticalFast,
  GlobeSpinClockwiseFast,
  GlobeSpinCounterClockwiseFast,
  GlobeBounceUpFast,
  GlobeBounceDownFast,
  GlobeBounceLeftFast,
  GlobeBounceRightFast,
  GlobePulseFastFast,
  GlobePulseSlowFast,
  GlobeWaveFastFast,
  GlobeWaveSlowFast,
  GlobeShakeFastFast,
  GlobeShakeSlowFast,
  GlobeTrembleFastFast,
  GlobeTrembleSlowFast,
  GlobeVibrateFastFast,
  GlobeVibrateSlowFast,
  GlobeOscillateFastFast,
  GlobeOscillateSlowFast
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
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"

interface SystemMetric {
  name: string
  value: number
  unit: string
  trend: "up" | "down" | "stable"
  change: number
  status: "normal" | "warning" | "critical"
  icon: React.ReactNode
  threshold?: {
    warning: number
    critical: number
  }
}

interface LogEntry {
  id: string
  timestamp: string
  level: "INFO" | "WARN" | "ERROR" | "DEBUG"
  source: string
  message: string
  details?: string
  userId?: string
  sessionId?: string
  ip?: string
  userAgent?: string
  stackTrace?: string
  context?: Record<string, any>
}

interface WebhookEvent {
  id: string
  timestamp: string
  eventType: string
  source: string
  status: "success" | "failed" | "pending"
  responseTime: number
  statusCode?: number
  payload?: any
  error?: string
  retryCount?: number
  nextRetry?: string
}

interface Alert {
  id: string
  timestamp: string
  type: "system" | "security" | "performance" | "error"
  severity: "low" | "medium" | "high" | "critical"
  title: string
  message: string
  source: string
  acknowledged: boolean
  resolved: boolean
  assignedTo?: string
  tags?: string[]
}

interface ServiceHealth {
  name: string
  status: "healthy" | "warning" | "error" | "offline"
  uptime: number
  lastCheck: string
  responseTime: number
  errorRate: number
  dependencies?: string[]
  version?: string
  environment?: string
  region?: string
  endpoint?: string
}

export function MonitoringSection() {
  const [timeRange, setTimeRange] = useState("1h")
  const [logLevel, setLogLevel] = useState("ALL")
  const [searchQuery, setSearchQuery] = useState("")
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [selectedLog, setSelectedLog] = useState<LogEntry | null>(null)
  const [isLogDetailsOpen, setIsLogDetailsOpen] = useState(false)
  const [selectedAlert, setSelectedAlert] = useState<Alert | null>(null)
  const [isAlertDetailsOpen, setIsAlertDetailsOpen] = useState(false)
  const [isNotificationsEnabled, setIsNotificationsEnabled] = useState(true)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [refreshInterval, setRefreshInterval] = useState(30)

  const systemMetrics: SystemMetric[] = [
    {
      name: "CPU Usage",
      value: 45,
      unit: "%",
      trend: "up",
      change: 5,
      status: "normal",
      icon: <Cpu className="h-4 w-4" />,
      threshold: { warning: 70, critical: 90 }
    },
    {
      name: "Memory",
      value: 67,
      unit: "%",
      trend: "stable",
      change: 0,
      status: "normal",
      icon: <Gauge className="h-4 w-4" />,
      threshold: { warning: 80, critical: 95 }
    },
    {
      name: "Disk Space",
      value: 23,
      unit: "%",
      trend: "down",
      change: -2,
      status: "normal",
      icon: <HardDrive className="h-4 w-4" />,
      threshold: { warning: 80, critical: 95 }
    },
    {
      name: "Network I/O",
      value: 125,
      unit: "MB/s",
      trend: "up",
      change: 15,
      status: "normal",
      icon: <Network className="h-4 w-4" />,
      threshold: { warning: 500, critical: 1000 }
    },
    {
      name: "Active Connections",
      value: 342,
      unit: "",
      trend: "up",
      change: 28,
      status: "normal",
      icon: <Wifi className="h-4 w-4" />,
      threshold: { warning: 500, critical: 1000 }
    },
    {
      name: "Response Time",
      value: 145,
      unit: "ms",
      trend: "down",
      change: -12,
      status: "normal",
      icon: <Timer className="h-4 w-4" />,
      threshold: { warning: 500, critical: 1000 }
    }
  ]

  const logEntries: LogEntry[] = [
    {
      id: "1",
      timestamp: "2024-01-15 14:30:25",
      level: "INFO",
      source: "WhatsApp Bot",
      message: "Bot instance connected successfully",
      details: "Bot ID: 1, Phone: +60123456789",
      userId: "user123",
      sessionId: "sess456",
      ip: "192.168.1.100",
      userAgent: "WhatsApp/2.23.24.85",
      context: { botId: "1", phoneNumber: "+60123456789", status: "connected" }
    },
    {
      id: "2",
      timestamp: "2024-01-15 14:29:18",
      level: "WARN",
      source: "AI Service",
      message: "High response time detected",
      details: "Service: GPT-4, Response time: 2.3s",
      context: { service: "GPT-4", responseTime: 2300, threshold: 2000 }
    },
    {
      id: "3",
      timestamp: "2024-01-15 14:28:45",
      level: "ERROR",
      source: "Webhook",
      message: "Failed to process webhook",
      details: "Status: 500, Error: Internal server error",
      stackTrace: "Error: Internal server error\n    at WebhookHandler.process (/app/src/webhook.js:45:12)\n    at async Promise.all (/app/src/index.js:23:5)",
      context: { webhookId: "web789", statusCode: 500, error: "Internal server error" }
    },
    {
      id: "4",
      timestamp: "2024-01-15 14:27:12",
      level: "INFO",
      source: "Database",
      message: "Connection pool optimized",
      details: "Active connections: 15, Available: 35",
      context: { activeConnections: 15, availableConnections: 35, totalConnections: 50 }
    },
    {
      id: "5",
      timestamp: "2024-01-15 14:26:33",
      level: "DEBUG",
      source: "API Gateway",
      message: "Request processed successfully",
      details: "Method: POST, Path: /api/messages, Duration: 120ms",
      context: { method: "POST", path: "/api/messages", duration: 120, statusCode: 200 }
    }
  ]

  const webhookEvents: WebhookEvent[] = [
    {
      id: "1",
      timestamp: "2024-01-15 14:30:25",
      eventType: "message_received",
      source: "WhatsApp",
      status: "success",
      responseTime: 145,
      statusCode: 200,
      payload: { messageId: "msg123", from: "+60123456789", text: "Hello" }
    },
    {
      id: "2",
      timestamp: "2024-01-15 14:29:18",
      eventType: "message_sent",
      source: "WhatsApp",
      status: "success",
      responseTime: 89,
      statusCode: 200,
      payload: { messageId: "msg456", to: "+60198765432", text: "Hi there!" }
    },
    {
      id: "3",
      timestamp: "2024-01-15 14:28:45",
      eventType: "delivery_confirmation",
      source: "WhatsApp",
      status: "failed",
      responseTime: 5000,
      statusCode: 500,
      error: "Connection timeout",
      retryCount: 2,
      nextRetry: "2024-01-15 14:33:45"
    },
    {
      id: "4",
      timestamp: "2024-01-15 14:27:12",
      eventType: "status_update",
      source: "WhatsApp",
      status: "success",
      responseTime: 67,
      statusCode: 200,
      payload: { messageId: "msg789", status: "read" }
    }
  ]

  const alerts: Alert[] = [
    {
      id: "1",
      timestamp: "2024-01-15 14:30:25",
      type: "performance",
      severity: "medium",
      title: "High Response Time",
      message: "AI Service response time exceeded threshold",
      source: "AI Service Monitor",
      acknowledged: false,
      resolved: false,
      tags: ["performance", "ai-service"]
    },
    {
      id: "2",
      timestamp: "2024-01-15 14:28:45",
      type: "error",
      severity: "high",
      title: "Webhook Processing Failed",
      message: "Multiple webhook failures detected",
      source: "Webhook Monitor",
      acknowledged: true,
      resolved: false,
      assignedTo: "admin",
      tags: ["error", "webhook"]
    },
    {
      id: "3",
      timestamp: "2024-01-15 14:25:12",
      type: "system",
      severity: "low",
      title: "Disk Space Warning",
      message: "Disk usage approaching warning threshold",
      source: "System Monitor",
      acknowledged: false,
      resolved: true,
      tags: ["system", "disk"]
    }
  ]

  const serviceHealth: ServiceHealth[] = [
    {
      name: "API Gateway",
      status: "healthy",
      uptime: 99.9,
      lastCheck: "2 seconds ago",
      responseTime: 45,
      errorRate: 0.1,
      dependencies: ["Database", "Redis", "AI Service"],
      version: "1.2.3",
      environment: "production",
      region: "us-east-1",
      endpoint: "https://api.example.com"
    },
    {
      name: "WhatsApp Bot",
      status: "healthy",
      uptime: 99.5,
      lastCheck: "5 seconds ago",
      responseTime: 120,
      errorRate: 0.5,
      dependencies: ["API Gateway", "WhatsApp API"],
      version: "2.1.0",
      environment: "production",
      region: "us-east-1"
    },
    {
      name: "AI Service",
      status: "warning",
      uptime: 98.7,
      lastCheck: "10 seconds ago",
      responseTime: 250,
      errorRate: 2.3,
      dependencies: ["OpenAI API", "Anthropic API"],
      version: "3.0.1",
      environment: "production",
      region: "us-west-2"
    },
    {
      name: "Database",
      status: "healthy",
      uptime: 99.99,
      lastCheck: "1 second ago",
      responseTime: 15,
      errorRate: 0.01,
      dependencies: [],
      version: "14.2",
      environment: "production",
      region: "us-east-1"
    },
    {
      name: "Redis Cache",
      status: "healthy",
      uptime: 99.8,
      lastCheck: "3 seconds ago",
      responseTime: 5,
      errorRate: 0.2,
      dependencies: [],
      version: "7.0.5",
      environment: "production",
      region: "us-east-1"
    }
  ]

  useEffect(() => {
    if (!autoRefresh) return

    const interval = setInterval(() => {
      handleRefresh()
    }, refreshInterval * 1000)

    return () => clearInterval(interval)
  }, [autoRefresh, refreshInterval])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000))
    setIsRefreshing(false)
    toast.success("Monitoring data refreshed")
  }

  const acknowledgeAlert = (alertId: string) => {
    toast.success("Alert acknowledged")
  }

  const resolveAlert = (alertId: string) => {
    toast.success("Alert resolved")
  }

  const exportLogs = () => {
    toast.success("Logs exported successfully")
  }

  const clearLogs = () => {
    toast.success("Logs cleared")
  }

  const getLogLevelColor = (level: string) => {
    switch (level) {
      case "ERROR":
        return "bg-red-100 text-red-800 border-red-200"
      case "WARN":
        return "bg-yellow-100 text-yellow-800 border-yellow-200"
      case "INFO":
        return "bg-blue-100 text-blue-800 border-blue-200"
      case "DEBUG":
        return "bg-gray-100 text-gray-800 border-gray-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const getAlertSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical":
        return "bg-red-100 text-red-800 border-red-200"
      case "high":
        return "bg-orange-100 text-orange-800 border-orange-200"
      case "medium":
        return "bg-yellow-100 text-yellow-800 border-yellow-200"
      case "low":
        return "bg-blue-100 text-blue-800 border-blue-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const getServiceStatusColor = (status: string) => {
    switch (status) {
      case "healthy":
        return "text-green-600 bg-green-50"
      case "warning":
        return "text-yellow-600 bg-yellow-50"
      case "error":
        return "text-red-600 bg-red-50"
      case "offline":
        return "text-gray-600 bg-gray-50"
      default:
        return "text-gray-600 bg-gray-50"
    }
  }

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case "up":
        return <TrendingUp className="h-3 w-3 text-green-500" />
      case "down":
        return <TrendingDown className="h-3 w-3 text-red-500" />
      case "stable":
        return <Minus className="h-3 w-3 text-gray-500" />
      default:
        return <Minus className="h-3 w-3 text-gray-500" />
    }
  }

  const getMetricStatusColor = (status: string) => {
    switch (status) {
      case "normal":
        return "text-green-600"
      case "warning":
        return "text-yellow-600"
      case "critical":
        return "text-red-600"
      default:
        return "text-gray-600"
    }
  }

  const filteredLogs = logEntries.filter(log => {
    const matchesLevel = logLevel === "ALL" || log.level === logLevel
    const matchesSearch = log.message.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.source.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesLevel && matchesSearch
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Monitoring</h1>
          <p className="text-muted-foreground">System health, logs, and performance metrics</p>
        </div>
        <div className="flex gap-2">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAutoRefresh(!autoRefresh)}
            >
              {autoRefresh ? <Timer className="h-4 w-4 mr-2" /> : <TimerOff className="h-4 w-4 mr-2" />}
              Auto Refresh
            </Button>
            {autoRefresh && (
              <Select value={refreshInterval.toString()} onValueChange={(value) => setRefreshInterval(parseInt(value))}>
                <SelectTrigger className="w-20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10s</SelectItem>
                  <SelectItem value="30">30s</SelectItem>
                  <SelectItem value="60">1m</SelectItem>
                  <SelectItem value="300">5m</SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsNotificationsEnabled(!isNotificationsEnabled)}
          >
            {isNotificationsEnabled ? <Bell className="h-4 w-4 mr-2" /> : <BellOff className="h-4 w-4 mr-2" />}
            Notifications
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
          >
            <RefreshCw className={cn("h-4 w-4 mr-2", isRefreshing && "animate-spin")} />
            Refresh
          </Button>
        </div>
      </div>

      {/* System Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {systemMetrics.map((metric) => (
          <Card key={metric.name}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{metric.name}</CardTitle>
              <div className="flex items-center gap-2">
                {metric.icon}
                <div className={cn("text-xs", getMetricStatusColor(metric.status))}>
                  {getTrendIcon(metric.trend)}
                  <span className="ml-1">{metric.change > 0 ? '+' : ''}{metric.change}{metric.unit}</span>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-2xl font-bold">
                  {metric.value}{metric.unit}
                </div>
                <div className="flex items-center gap-1">
                  <div className={cn(
                    "w-2 h-2 rounded-full",
                    metric.status === "normal" ? "bg-green-500" :
                      metric.status === "warning" ? "bg-yellow-500" :
                        metric.status === "critical" ? "bg-red-500" : "bg-gray-500"
                  )} />
                  <span className="text-xs text-muted-foreground capitalize">
                    {metric.status}
                  </span>
                </div>
              </div>
              <Progress
                value={metric.threshold ? (metric.value / metric.threshold.critical) * 100 : 50}
                className="mt-2"
              />
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Content */}
      <Tabs defaultValue="logs" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="logs">Logs</TabsTrigger>
          <TabsTrigger value="webhooks">Webhooks</TabsTrigger>
          <TabsTrigger value="alerts">Alerts</TabsTrigger>
          <TabsTrigger value="services">Services</TabsTrigger>
        </TabsList>

        {/* Logs Tab */}
        <TabsContent value="logs" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>System Logs</CardTitle>
                  <CardDescription>Real-time system logs and events</CardDescription>
                </div>
                <div className="flex gap-2">
                  <div className="relative">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search logs..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-8 w-64"
                    />
                  </div>
                  <Select value={logLevel} onValueChange={setLogLevel}>
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Levels</SelectItem>
                      <SelectItem value="ERROR">Error</SelectItem>
                      <SelectItem value="WARN">Warning</SelectItem>
                      <SelectItem value="INFO">Info</SelectItem>
                      <SelectItem value="DEBUG">Debug</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="outline" size="sm" onClick={exportLogs}>
                    <Download className="h-4 w-4 mr-2" />
                    Export
                  </Button>
                  <Button variant="outline" size="sm" onClick={clearLogs}>
                    <Trash2 className="h-4 w-4 mr-2" />
                    Clear
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px]">
                <div className="space-y-2">
                  {filteredLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-start gap-3 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer"
                      onClick={() => {
                        setSelectedLog(log)
                        setIsLogDetailsOpen(true)
                      }}
                    >
                      <div className={cn(
                        "px-2 py-1 rounded text-xs font-medium",
                        getLogLevelColor(log.level)
                      )}>
                        {log.level}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-sm">{log.source}</span>
                          <span className="text-xs text-muted-foreground">{log.timestamp}</span>
                        </div>
                        <p className="text-sm">{log.message}</p>
                        {log.details && (
                          <p className="text-xs text-muted-foreground mt-1">{log.details}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Webhooks Tab */}
        <TabsContent value="webhooks" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Webhook Events</CardTitle>
                  <CardDescription>Recent webhook events and processing status</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Select value={timeRange} onValueChange={setTimeRange}>
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1h">Last Hour</SelectItem>
                      <SelectItem value="6h">Last 6 Hours</SelectItem>
                      <SelectItem value="24h">Last 24 Hours</SelectItem>
                      <SelectItem value="7d">Last 7 Days</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-2" />
                    Export
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px]">
                <div className="space-y-2">
                  {webhookEvents.map((event) => (
                    <div
                      key={event.id}
                      className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted/50"
                    >
                      <div className={cn(
                        "px-2 py-1 rounded text-xs font-medium",
                        event.status === "success" ? "bg-green-100 text-green-800" :
                          event.status === "failed" ? "bg-red-100 text-red-800" :
                            "bg-yellow-100 text-yellow-800"
                      )}>
                        {event.status}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-sm">{event.eventType}</span>
                          <span className="text-xs text-muted-foreground">{event.source}</span>
                          <span className="text-xs text-muted-foreground">{event.timestamp}</span>
                        </div>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span>Response: {event.responseTime}ms</span>
                          {event.statusCode && <span>Status: {event.statusCode}</span>}
                          {event.retryCount && <span>Retries: {event.retryCount}</span>}
                        </div>
                        {event.error && (
                          <p className="text-xs text-red-600 mt-1">{event.error}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Alerts Tab */}
        <TabsContent value="alerts" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>System Alerts</CardTitle>
                  <CardDescription>Active and resolved system alerts</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm">
                    <Filter className="h-4 w-4 mr-2" />
                    Filter
                  </Button>
                  <Button variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-2" />
                    Export
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px]">
                <div className="space-y-2">
                  {alerts.map((alert) => (
                    <div
                      key={alert.id}
                      className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted/50"
                    >
                      <div className={cn(
                        "px-2 py-1 rounded text-xs font-medium",
                        getAlertSeverityColor(alert.severity)
                      )}>
                        {alert.severity}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-sm">{alert.title}</span>
                          <span className="text-xs text-muted-foreground">{alert.timestamp}</span>
                          {alert.acknowledged && (
                            <Badge variant="secondary" className="text-xs">Acknowledged</Badge>
                          )}
                          {alert.resolved && (
                            <Badge variant="outline" className="text-xs">Resolved</Badge>
                          )}
                        </div>
                        <p className="text-sm">{alert.message}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-muted-foreground">{alert.source}</span>
                          {alert.assignedTo && (
                            <span className="text-xs text-muted-foreground">Assigned to: {alert.assignedTo}</span>
                          )}
                        </div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => {
                            setSelectedAlert(alert)
                            setIsAlertDetailsOpen(true)
                          }}>
                            <Eye className="h-4 w-4 mr-2" />
                            View Details
                          </DropdownMenuItem>
                          {!alert.acknowledged && (
                            <DropdownMenuItem onClick={() => acknowledgeAlert(alert.id)}>
                              <CheckCircle className="h-4 w-4 mr-2" />
                              Acknowledge
                            </DropdownMenuItem>
                          )}
                          {!alert.resolved && (
                            <DropdownMenuItem onClick={() => resolveAlert(alert.id)}>
                              <AlertCircle className="h-4 w-4 mr-2" />
                              Resolve
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Services Tab */}
        <TabsContent value="services" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Service Health</CardTitle>
                  <CardDescription>Real-time service status and performance</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm">
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Refresh All
                  </Button>
                  <Button variant="outline" size="sm">
                    <Settings className="h-4 w-4 mr-2" />
                    Configure
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {serviceHealth.map((service) => (
                  <Card key={service.name}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg">{service.name}</CardTitle>
                        <div className={cn(
                          "px-2 py-1 rounded text-xs font-medium",
                          getServiceStatusColor(service.status)
                        )}>
                          {service.status}
                        </div>
                      </div>
                      <CardDescription>
                        {service.version} • {service.environment}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex justify-between text-sm">
                          <span>Uptime</span>
                          <span className="font-medium">{service.uptime}%</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span>Response Time</span>
                          <span className="font-medium">{service.responseTime}ms</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span>Error Rate</span>
                          <span className="font-medium">{service.errorRate}%</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span>Last Check</span>
                          <span className="font-medium">{service.lastCheck}</span>
                        </div>
                        {service.dependencies && service.dependencies.length > 0 && (
                          <div>
                            <span className="text-sm text-muted-foreground">Dependencies:</span>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {service.dependencies.map((dep, index) => (
                                <Badge key={index} variant="outline" className="text-xs">
                                  {dep}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Log Details Dialog */}
      <Dialog open={isLogDetailsOpen} onOpenChange={setIsLogDetailsOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Log Details</DialogTitle>
            <DialogDescription>
              Detailed information about the selected log entry
            </DialogDescription>
          </DialogHeader>
          {selectedLog && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm text-muted-foreground">Timestamp</Label>
                  <p className="font-medium">{selectedLog.timestamp}</p>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Level</Label>
                  <div className={cn(
                    "px-2 py-1 rounded text-xs font-medium inline-block mt-1",
                    getLogLevelColor(selectedLog.level)
                  )}>
                    {selectedLog.level}
                  </div>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Source</Label>
                  <p className="font-medium">{selectedLog.source}</p>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">User ID</Label>
                  <p className="font-medium">{selectedLog.userId || "N/A"}</p>
                </div>
              </div>
              <div>
                <Label className="text-sm text-muted-foreground">Message</Label>
                <p className="font-medium">{selectedLog.message}</p>
              </div>
              {selectedLog.details && (
                <div>
                  <Label className="text-sm text-muted-foreground">Details</Label>
                  <p className="font-medium">{selectedLog.details}</p>
                </div>
              )}
              {selectedLog.context && (
                <div>
                  <Label className="text-sm text-muted-foreground">Context</Label>
                  <pre className="text-xs bg-muted p-2 rounded mt-1 overflow-auto">
                    {JSON.stringify(selectedLog.context, null, 2)}
                  </pre>
                </div>
              )}
              {selectedLog.stackTrace && (
                <div>
                  <Label className="text-sm text-muted-foreground">Stack Trace</Label>
                  <pre className="text-xs bg-muted p-2 rounded mt-1 overflow-auto">
                    {selectedLog.stackTrace}
                  </pre>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Alert Details Dialog */}
      <Dialog open={isAlertDetailsOpen} onOpenChange={setIsAlertDetailsOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Alert Details</DialogTitle>
            <DialogDescription>
              Detailed information about the selected alert
            </DialogDescription>
          </DialogHeader>
          {selectedAlert && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm text-muted-foreground">Timestamp</Label>
                  <p className="font-medium">{selectedAlert.timestamp}</p>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Severity</Label>
                  <div className={cn(
                    "px-2 py-1 rounded text-xs font-medium inline-block mt-1",
                    getAlertSeverityColor(selectedAlert.severity)
                  )}>
                    {selectedAlert.severity}
                  </div>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Type</Label>
                  <p className="font-medium">{selectedAlert.type}</p>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Source</Label>
                  <p className="font-medium">{selectedAlert.source}</p>
                </div>
              </div>
              <div>
                <Label className="text-sm text-muted-foreground">Title</Label>
                <p className="font-medium">{selectedAlert.title}</p>
              </div>
              <div>
                <Label className="text-sm text-muted-foreground">Message</Label>
                <p className="font-medium">{selectedAlert.message}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm text-muted-foreground">Acknowledged</Label>
                  <p className="font-medium">{selectedAlert.acknowledged ? "Yes" : "No"}</p>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Resolved</Label>
                  <p className="font-medium">{selectedAlert.resolved ? "Yes" : "No"}</p>
                </div>
              </div>
              {selectedAlert.assignedTo && (
                <div>
                  <Label className="text-sm text-muted-foreground">Assigned To</Label>
                  <p className="font-medium">{selectedAlert.assignedTo}</p>
                </div>
              )}
              {selectedAlert.tags && selectedAlert.tags.length > 0 && (
                <div>
                  <Label className="text-sm text-muted-foreground">Tags</Label>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {selectedAlert.tags.map((tag, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}