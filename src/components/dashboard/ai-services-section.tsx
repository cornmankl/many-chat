"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Switch } from "@/components/ui/switch"
import { Progress } from "@/components/ui/progress"
import {
  Brain,
  Plus,
  Settings,
  Activity,
  CheckCircle,
  XCircle,
  Zap,
  MessageSquare,
  BarChart3,
  Key,
  Globe,
  RefreshCw,
  MoreVertical,
  Trash2,
  Copy,
  Download,
  Upload,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Clock,
  Cpu,
  Server,
  Wifi,
  WifiOff,
  Play,
  Pause,
  TestTube,
  Eye,
  Edit,
  Save,
  ArrowUpRight,
  ArrowDownRight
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

interface AIService {
  id: string
  name: string
  type: string
  provider: string
  isActive: boolean
  status: "HEALTHY" | "WARNING" | "ERROR" | "DEGRADED"
  config: {
    model?: string
    apiKey?: string
    baseUrl?: string
    maxTokens?: number
    temperature?: number
    topP?: number
    frequencyPenalty?: number
    presencePenalty?: number
  }
  usage: {
    requests: number
    tokens: number
    cost: number
    lastUsed: string
    avgResponseTime: number
    successRate: number
  }
  limits: {
    requestsPerMinute: number
    tokensPerDay: number
    maxCostPerDay: number
  }
  createdAt: string
  updatedAt: string
}

interface ServiceMetrics {
  totalRequests: number
  totalTokens: number
  totalCost: number
  avgResponseTime: number
  successRate: number
  errorRate: number
  topServices: Array<{
    name: string
    requests: number
    cost: number
  }>
}

export function AIServicesSection() {
  const [aiServices, setAIServices] = useState<AIService[]>([
    {
      id: "1",
      name: "GPT-4 Turbo",
      type: "openai",
      provider: "OpenAI",
      isActive: true,
      status: "HEALTHY",
      config: {
        model: "gpt-4-turbo",
        maxTokens: 1000,
        temperature: 0.7,
        topP: 0.9,
        frequencyPenalty: 0.1,
        presencePenalty: 0.1
      },
      usage: {
        requests: 1234,
        tokens: 45678,
        cost: 45.67,
        lastUsed: "2 minutes ago",
        avgResponseTime: 1.2,
        successRate: 98.5
      },
      limits: {
        requestsPerMinute: 60,
        tokensPerDay: 100000,
        maxCostPerDay: 100
      },
      createdAt: "2024-01-01",
      updatedAt: "2024-01-15"
    },
    {
      id: "2",
      name: "Claude 3 Sonnet",
      type: "anthropic",
      provider: "Anthropic",
      isActive: true,
      status: "HEALTHY",
      config: {
        model: "claude-3-sonnet-20240229",
        maxTokens: 2000,
        temperature: 0.5,
        topP: 0.8,
        frequencyPenalty: 0.0,
        presencePenalty: 0.0
      },
      usage: {
        requests: 856,
        tokens: 32456,
        cost: 32.45,
        lastUsed: "5 minutes ago",
        avgResponseTime: 0.9,
        successRate: 99.2
      },
      limits: {
        requestsPerMinute: 50,
        tokensPerDay: 80000,
        maxCostPerDay: 80
      },
      createdAt: "2024-01-05",
      updatedAt: "2024-01-18"
    },
    {
      id: "3",
      name: "GLM-4.6",
      type: "zhipuai",
      provider: "Zhipu AI",
      isActive: true,
      status: "HEALTHY",
      config: {
        model: "glm-4",
        maxTokens: 1000,
        temperature: 0.7,
        topP: 0.9,
        frequencyPenalty: 0.0,
        presencePenalty: 0.0
      },
      usage: {
        requests: 432,
        tokens: 21543,
        cost: 21.54,
        lastUsed: "1 minute ago",
        avgResponseTime: 0.8,
        successRate: 99.7
      },
      limits: {
        requestsPerMinute: 40,
        tokensPerDay: 60000,
        maxCostPerDay: 60
      },
      createdAt: "2024-01-10",
      updatedAt: "2024-01-20"
    }
  ])

  const [selectedService, setSelectedService] = useState<AIService | null>(null)
  const [isConfigDialogOpen, setIsConfigDialogOpen] = useState(false)
  const [isMetricsDialogOpen, setIsMetricsDialogOpen] = useState(false)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isTestDialogOpen, setIsTestDialogOpen] = useState(false)
  const [metrics, setMetrics] = useState<ServiceMetrics | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [testResult, setTestResult] = useState<string | null>(null)
  const [isTesting, setIsTesting] = useState(false)

  useEffect(() => {
    // Simulate real-time updates
    const interval = setInterval(() => {
      setAIServices(prevServices =>
        prevServices.map(service => {
          if (service.isActive) {
            const requestIncrement = Math.floor(Math.random() * 3)
            const tokenIncrement = Math.floor(Math.random() * 100)
            const costIncrement = (tokenIncrement / 1000) * 0.002

            return {
              ...service,
              usage: {
                ...service.usage,
                requests: service.usage.requests + requestIncrement,
                tokens: service.usage.tokens + tokenIncrement,
                cost: service.usage.cost + costIncrement,
                lastUsed: "Just now"
              }
            }
          }
          return service
        })
      )
    }, 10000)

    return () => clearInterval(interval)
  }, [])

  const toggleService = (serviceId: string) => {
    setAIServices(prevServices =>
      prevServices.map(service =>
        service.id === serviceId
          ? { ...service, isActive: !service.isActive }
          : service
      )
    )

    const service = aiServices.find(s => s.id === serviceId)
    toast.success(`Service ${service?.name} ${service?.isActive ? 'deactivated' : 'activated'}`)
  }

  const testService = async (serviceId: string) => {
    setIsTesting(true)
    setTestResult(null)

    const service = aiServices.find(s => s.id === serviceId)
    if (!service) return

    // Simulate API test
    setTimeout(() => {
      const success = Math.random() > 0.2
      if (success) {
        setTestResult(`✅ Test successful! Response time: ${(Math.random() * 2 + 0.5).toFixed(2)}s`)
        toast.success(`Test for ${service.name} completed successfully`)
      } else {
        setTestResult(`❌ Test failed: Connection timeout`)
        toast.error(`Test for ${service.name} failed`)
      }
      setIsTesting(false)
    }, 2000)
  }

  const deleteService = (serviceId: string) => {
    const service = aiServices.find(s => s.id === serviceId)
    if (service) {
      setAIServices(prevServices => prevServices.filter(s => s.id !== serviceId))
      toast.success(`Service ${service.name} deleted`)
    }
  }

  const duplicateService = (service: AIService) => {
    const newService: AIService = {
      ...service,
      id: Date.now().toString(),
      name: `${service.name} (Copy)`,
      isActive: false,
      usage: {
        requests: 0,
        tokens: 0,
        cost: 0,
        lastUsed: "Never",
        avgResponseTime: 0,
        successRate: 0
      }
    }
    setAIServices([...aiServices, newService])
    toast.success(`Service ${service.name} duplicated`)
  }

  const exportServiceConfig = (service: AIService) => {
    const config = {
      name: service.name,
      type: service.type,
      provider: service.provider,
      config: service.config,
      limits: service.limits
    }

    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${service.name.toLowerCase().replace(/\s+/g, '-')}-config.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    toast.success(`Configuration for ${service.name} exported`)
  }

  const fetchMetrics = async () => {
    // Simulate API call
    const metricsData: ServiceMetrics = {
      totalRequests: aiServices.reduce((acc, service) => acc + service.usage.requests, 0),
      totalTokens: aiServices.reduce((acc, service) => acc + service.usage.tokens, 0),
      totalCost: aiServices.reduce((acc, service) => acc + service.usage.cost, 0),
      avgResponseTime: aiServices.reduce((acc, service) => acc + service.usage.avgResponseTime, 0) / aiServices.length,
      successRate: aiServices.reduce((acc, service) => acc + service.usage.successRate, 0) / aiServices.length,
      errorRate: 100 - (aiServices.reduce((acc, service) => acc + service.usage.successRate, 0) / aiServices.length),
      topServices: aiServices
        .sort((a, b) => b.usage.requests - a.usage.requests)
        .slice(0, 3)
        .map(service => ({
          name: service.name,
          requests: service.usage.requests,
          cost: service.usage.cost
        }))
    }

    setMetrics(metricsData)
    toast.success("Metrics refreshed successfully")
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "HEALTHY":
        return "text-green-600 bg-green-50"
      case "WARNING":
        return "text-yellow-600 bg-yellow-50"
      case "ERROR":
        return "text-red-600 bg-red-50"
      case "DEGRADED":
        return "text-orange-600 bg-orange-50"
      default:
        return "text-gray-600 bg-gray-50"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "HEALTHY":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "WARNING":
        return <AlertCircle className="h-4 w-4 text-yellow-500" />
      case "ERROR":
        return <XCircle className="h-4 w-4 text-red-500" />
      case "DEGRADED":
        return <AlertCircle className="h-4 w-4 text-orange-500" />
      default:
        return <AlertCircle className="h-4 w-4 text-gray-500" />
    }
  }

  const getProviderIcon = (provider: string) => {
    switch (provider.toLowerCase()) {
      case "openai":
        return <Brain className="h-4 w-4" />
      case "anthropic":
        return <Brain className="h-4 w-4" />
      case "google":
        return <Brain className="h-4 w-4" />
      case "zhipu ai":
        return <Brain className="h-4 w-4" />
      default:
        return <Server className="h-4 w-4" />
    }
  }

  const handleRefreshAll = async () => {
    setIsRefreshing(true)
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000))
    setIsRefreshing(false)
    toast.success("All services refreshed successfully")
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">AI Services</h1>
          <p className="text-muted-foreground">Manage and monitor AI service integrations</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={handleRefreshAll}
            disabled={isRefreshing}
          >
            <RefreshCw className={cn("mr-2 h-4 w-4", isRefreshing && "animate-spin")} />
            Refresh
          </Button>
          <Button onClick={() => setIsMetricsDialogOpen(true)}>
            <BarChart3 className="mr-2 h-4 w-4" />
            Metrics
          </Button>
          <Button onClick={() => setIsCreateDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Service
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Services</CardTitle>
            <Brain className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{aiServices.length}</div>
            <p className="text-xs text-muted-foreground">
              {aiServices.filter(s => s.isActive).length} active
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Requests</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {aiServices.reduce((acc, service) => acc + service.usage.requests, 0).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              <TrendingUp className="inline h-3 w-3 mr-1" />
              +12% from last hour
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Tokens</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {aiServices.reduce((acc, service) => acc + service.usage.tokens, 0).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              <TrendingUp className="inline h-3 w-3 mr-1" />
              +8% from last hour
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Cost</CardTitle>
            <Globe className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${aiServices.reduce((acc, service) => acc + service.usage.cost, 0).toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">
              <TrendingDown className="inline h-3 w-3 mr-1" />
              -3% from yesterday
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Services List */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {aiServices.map((service) => (
          <Card key={service.id} className="relative">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {getProviderIcon(service.provider)}
                  <div>
                    <CardTitle className="text-lg">{service.name}</CardTitle>
                    <CardDescription>{service.provider}</CardDescription>
                  </div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                    <DropdownMenuItem
                      onClick={() => {
                        setSelectedService(service)
                        setIsConfigDialogOpen(true)
                      }}
                    >
                      <Edit className="mr-2 h-4 w-4" />
                      Configure
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => {
                        setSelectedService(service)
                        setIsTestDialogOpen(true)
                      }}
                    >
                      <TestTube className="mr-2 h-4 w-4" />
                      Test Connection
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => {
                        setSelectedService(service)
                        fetchMetrics()
                        setIsMetricsDialogOpen(true)
                      }}
                    >
                      <Eye className="mr-2 h-4 w-4" />
                      View Metrics
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => toggleService(service.id)}
                    >
                      {service.isActive ? (
                        <>
                          <Pause className="mr-2 h-4 w-4" />
                          Deactivate
                        </>
                      ) : (
                        <>
                          <Play className="mr-2 h-4 w-4" />
                          Activate
                        </>
                      )}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => duplicateService(service)}
                    >
                      <Copy className="mr-2 h-4 w-4" />
                      Duplicate
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => exportServiceConfig(service)}
                    >
                      <Download className="mr-2 h-4 w-4" />
                      Export Config
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => deleteService(service.id)}
                      className="text-red-600"
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <Badge className={getStatusColor(service.status)}>
                  {getStatusIcon(service.status)}
                  <span className="ml-1">{service.status}</span>
                </Badge>
                <Switch
                  checked={service.isActive}
                  onCheckedChange={() => toggleService(service.id)}
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Model</span>
                  <span className="font-medium">{service.config.model}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Requests</span>
                  <span className="font-medium">{service.usage.requests.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Tokens</span>
                  <span className="font-medium">{service.usage.tokens.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Cost</span>
                  <span className="font-medium">${service.usage.cost.toFixed(2)}</span>
                </div>
              </div>

              {service.isActive && (
                <div className="space-y-2 pt-2 border-t">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Response Time</span>
                    <span className="font-medium">{service.usage.avgResponseTime}s</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Success Rate</span>
                    <span className="font-medium">{service.usage.successRate}%</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Last Used</span>
                    <span className="font-medium">{service.usage.lastUsed}</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Create Service Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Add AI Service</DialogTitle>
            <DialogDescription>
              Configure a new AI service integration
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name" className="text-right">
                Name
              </Label>
              <Input
                id="name"
                placeholder="e.g., GPT-4 Turbo"
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="provider" className="text-right">
                Provider
              </Label>
              <Select>
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Select provider" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="openai">OpenAI</SelectItem>
                  <SelectItem value="anthropic">Anthropic</SelectItem>
                  <SelectItem value="google">Google</SelectItem>
                  <SelectItem value="zhipu">Zhipu AI</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="model" className="text-right">
                Model
              </Label>
              <Input
                id="model"
                placeholder="e.g., gpt-4-turbo"
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="apiKey" className="text-right">
                API Key
              </Label>
              <Input
                id="apiKey"
                type="password"
                placeholder="Enter API key"
                className="col-span-3"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <Button onClick={() => setIsCreateDialogOpen(false)}>
              Create Service
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Configuration Dialog */}
      <Dialog open={isConfigDialogOpen} onOpenChange={setIsConfigDialogOpen}>
        <DialogContent className="sm:max-w-[700px]">
          <DialogHeader>
            <DialogTitle>Configure AI Service</DialogTitle>
            <DialogDescription>
              Update settings for {selectedService?.name}
            </DialogDescription>
          </DialogHeader>
          {selectedService && (
            <Tabs defaultValue="basic" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="basic">Basic</TabsTrigger>
                <TabsTrigger value="advanced">Advanced</TabsTrigger>
                <TabsTrigger value="limits">Limits</TabsTrigger>
              </TabsList>
              <TabsContent value="basic" className="space-y-4">
                <div className="grid gap-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="config-name" className="text-right">
                      Name
                    </Label>
                    <Input
                      id="config-name"
                      defaultValue={selectedService.name}
                      className="col-span-3"
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="config-model" className="text-right">
                      Model
                    </Label>
                    <Input
                      id="config-model"
                      defaultValue={selectedService.config.model}
                      className="col-span-3"
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="config-apiKey" className="text-right">
                      API Key
                    </Label>
                    <Input
                      id="config-apiKey"
                      type="password"
                      defaultValue={selectedService.config.apiKey}
                      className="col-span-3"
                    />
                  </div>
                </div>
              </TabsContent>
              <TabsContent value="advanced" className="space-y-4">
                <div className="grid gap-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="config-maxTokens" className="text-right">
                      Max Tokens
                    </Label>
                    <Input
                      id="config-maxTokens"
                      type="number"
                      defaultValue={selectedService.config.maxTokens}
                      className="col-span-3"
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="config-temperature" className="text-right">
                      Temperature
                    </Label>
                    <Input
                      id="config-temperature"
                      type="number"
                      step="0.1"
                      min="0"
                      max="2"
                      defaultValue={selectedService.config.temperature}
                      className="col-span-3"
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="config-topP" className="text-right">
                      Top P
                    </Label>
                    <Input
                      id="config-topP"
                      type="number"
                      step="0.1"
                      min="0"
                      max="1"
                      defaultValue={selectedService.config.topP}
                      className="col-span-3"
                    />
                  </div>
                </div>
              </TabsContent>
              <TabsContent value="limits" className="space-y-4">
                <div className="grid gap-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="config-requestsPerMinute" className="text-right">
                      Requests/Minute
                    </Label>
                    <Input
                      id="config-requestsPerMinute"
                      type="number"
                      defaultValue={selectedService.limits.requestsPerMinute}
                      className="col-span-3"
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="config-tokensPerDay" className="text-right">
                      Tokens/Day
                    </Label>
                    <Input
                      id="config-tokensPerDay"
                      type="number"
                      defaultValue={selectedService.limits.tokensPerDay}
                      className="col-span-3"
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="config-maxCostPerDay" className="text-right">
                      Max Cost/Day
                    </Label>
                    <Input
                      id="config-maxCostPerDay"
                      type="number"
                      step="0.01"
                      defaultValue={selectedService.limits.maxCostPerDay}
                      className="col-span-3"
                    />
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          )}
          <div className="flex justify-end">
            <Button onClick={() => setIsConfigDialogOpen(false)}>
              Save Changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Test Dialog */}
      <Dialog open={isTestDialogOpen} onOpenChange={setIsTestDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Test Connection</DialogTitle>
            <DialogDescription>
              Test connection to {selectedService?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground">
                Testing connection to {selectedService?.provider} API...
              </p>
            </div>
            {testResult && (
              <div className="p-4 bg-muted rounded-lg">
                <pre className="text-sm whitespace-pre-wrap">{testResult}</pre>
              </div>
            )}
          </div>
          <div className="flex justify-end">
            <Button
              onClick={() => testService(selectedService?.id || '')}
              disabled={isTesting}
            >
              {isTesting ? "Testing..." : "Test Connection"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Metrics Dialog */}
      <Dialog open={isMetricsDialogOpen} onOpenChange={setIsMetricsDialogOpen}>
        <DialogContent className="sm:max-w-[700px]">
          <DialogHeader>
            <DialogTitle>Service Metrics</DialogTitle>
            <DialogDescription>
              Performance metrics for {selectedService?.name}
            </DialogDescription>
          </DialogHeader>
          {metrics && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Total Requests</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{metrics.totalRequests.toLocaleString()}</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Total Tokens</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{metrics.totalTokens.toLocaleString()}</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Total Cost</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">${metrics.totalCost.toFixed(2)}</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Avg Response Time</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{metrics.avgResponseTime}s</div>
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-4">
                <div>
                  <h4 className="font-medium mb-2">Success Rate</h4>
                  <div className="flex items-center gap-2">
                    <Progress value={metrics.successRate} className="flex-1" />
                    <span className="text-sm font-medium">{metrics.successRate.toFixed(1)}%</span>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-2">Error Rate</h4>
                  <div className="flex items-center gap-2">
                    <Progress value={metrics.errorRate} className="flex-1" />
                    <span className="text-sm font-medium">{metrics.errorRate.toFixed(1)}%</span>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-2">Top Services</h4>
                  <div className="space-y-2">
                    {metrics.topServices.map((service, index) => (
                      <div key={index} className="flex items-center justify-between p-2 border rounded">
                        <span className="font-medium">{service.name}</span>
                        <div className="text-right">
                          <div className="text-sm">{service.requests.toLocaleString()} requests</div>
                          <div className="text-xs text-muted-foreground">${service.cost.toFixed(2)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
