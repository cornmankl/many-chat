"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  Brain, 
  Key, 
  Settings, 
  CheckCircle, 
  XCircle, 
  Loader2,
  Zap,
  Globe,
  Shield
} from "lucide-react"

interface GLMConfig {
  apiKey: string
  baseUrl: string
  model: string
  maxTokens: number
  temperature: number
  isActive: boolean
}

interface GLMServiceProps {
  service?: {
    id: string
    name: string
    type: string
    isActive: boolean
    config: GLMConfig
    usage: {
      requests: number
      tokens: number
      lastUsed: string
    }
  }
  onSave?: (config: GLMConfig) => void
  onTest?: (config: GLMConfig) => Promise<void>
}

export function GLMConfig({ service, onSave, onTest }: GLMServiceProps) {
  const [config, setConfig] = useState<GLMConfig>(service?.config || {
    apiKey: "",
    baseUrl: "https://open.bigmodel.cn/api/paas/v4",
    model: "glm-4.5",
    maxTokens: 1000,
    temperature: 0.7,
    isActive: true
  })

  const [isTesting, setIsTesting] = useState(false)
  const [testResult, setTestResult] = useState<{
    success: boolean
    message: string
    details?: any
  } | null>(null)

  const [isSaving, setIsSaving] = useState(false)

  const handleTest = async () => {
    if (!config.apiKey) {
      setTestResult({
        success: false,
        message: "API key is required"
      })
      return
    }

    setIsTesting(true)
    setTestResult(null)

    try {
      const response = await fetch("/api/ai-services/glm/test", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          apiKey: config.apiKey,
          baseUrl: config.baseUrl,
          model: config.model
        })
      })

      const data = await response.json()
      
      if (response.ok) {
        setTestResult({
          success: true,
          message: data.message,
          details: data
        })
      } else {
        setTestResult({
          success: false,
          message: data.error || "Test failed",
          details: data
        })
      }
    } catch (error) {
      setTestResult({
        success: false,
        message: "Network error during test"
      })
    } finally {
      setIsTesting(false)
    }
  }

  const handleSave = async () => {
    if (!config.apiKey) {
      alert("API key is required")
      return
    }

    setIsSaving(true)
    try {
      if (onSave) {
        await onSave(config)
      }
    } finally {
      setIsSaving(false)
    }
  }

  const updateConfig = (key: keyof GLMConfig, value: any) => {
    setConfig(prev => ({ ...prev, [key]: value }))
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-purple-100 rounded-lg">
            <Brain className="h-6 w-6 text-purple-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold">GLM-4.5 Service</h3>
            <p className="text-sm text-muted-foreground">
              Advanced AI model by Zhipu AI
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={config.isActive ? "default" : "secondary"}>
            {config.isActive ? "Active" : "Inactive"}
          </Badge>
          <Switch
            checked={config.isActive}
            onCheckedChange={(checked) => updateConfig("isActive", checked)}
          />
        </div>
      </div>

      {/* Test Result */}
      {testResult && (
        <Alert className={testResult.success ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}>
          <div className="flex items-center gap-2">
            {testResult.success ? (
              <CheckCircle className="h-4 w-4 text-green-600" />
            ) : (
              <XCircle className="h-4 w-4 text-red-600" />
            )}
            <AlertDescription className="font-medium">
              {testResult.message}
            </AlertDescription>
          </div>
          {testResult.details && (
            <div className="mt-2 text-xs text-muted-foreground">
              <pre className="whitespace-pre-wrap">
                {JSON.stringify(testResult.details, null, 2)}
              </pre>
            </div>
          )}
        </Alert>
      )}

      {/* Configuration Tabs */}
      <Tabs defaultValue="basic" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="basic">Basic Config</TabsTrigger>
          <TabsTrigger value="advanced">Advanced</TabsTrigger>
          <TabsTrigger value="usage">Usage Stats</TabsTrigger>
        </TabsList>

        <TabsContent value="basic" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Key className="h-4 w-4" />
                API Configuration
              </CardTitle>
              <CardDescription>
                Configure your GLM-4.5 API credentials
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="api-key">API Key *</Label>
                <Input
                  id="api-key"
                  type="password"
                  placeholder="Enter your GLM API key"
                  value={config.apiKey}
                  onChange={(e) => updateConfig("apiKey", e.target.value)}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Get your API key from the Zhipu AI console
                </p>
              </div>

              <div>
                <Label htmlFor="base-url">Base URL</Label>
                <Input
                  id="base-url"
                  placeholder="https://open.bigmodel.cn/api/paas/v4"
                  value={config.baseUrl}
                  onChange={(e) => updateConfig("baseUrl", e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="model">Model</Label>
                <Input
                  id="model"
                  placeholder="glm-4.5"
                  value={config.model}
                  onChange={(e) => updateConfig("model", e.target.value)}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Supported models: glm-4.5, glm-4, glm-3-turbo
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-4 w-4" />
                Model Parameters
              </CardTitle>
              <CardDescription>
                Configure GLM model behavior
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="max-tokens">Max Tokens</Label>
                <Input
                  id="max-tokens"
                  type="number"
                  min="1"
                  max="8192"
                  value={config.maxTokens}
                  onChange={(e) => updateConfig("maxTokens", parseInt(e.target.value))}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Maximum response length (1-8192)
                </p>
              </div>

              <div>
                <Label htmlFor="temperature">Temperature</Label>
                <Input
                  id="temperature"
                  type="number"
                  step="0.1"
                  min="0"
                  max="2"
                  value={config.temperature}
                  onChange={(e) => updateConfig("temperature", parseFloat(e.target.value))}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Response randomness (0.0-2.0)
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="advanced" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-4 w-4" />
                Security & Privacy
              </CardTitle>
              <CardDescription>
                GLM-4.5 security and data handling settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Data Privacy</p>
                    <p className="text-sm text-muted-foreground">
                      Your data is processed securely and not used for training
                    </p>
                  </div>
                  <CheckCircle className="h-5 w-5 text-green-500" />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">API Encryption</p>
                    <p className="text-sm text-muted-foreground">
                      All API calls are encrypted with TLS 1.3
                    </p>
                  </div>
                  <CheckCircle className="h-5 w-5 text-green-500" />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Rate Limiting</p>
                    <p className="text-sm text-muted-foreground">
                      Built-in rate limiting to prevent abuse
                    </p>
                  </div>
                  <CheckCircle className="h-5 w-5 text-green-500" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-4 w-4" />
                API Endpoints
              </CardTitle>
              <CardDescription>
                Available GLM-4.5 API endpoints
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="font-medium">Chat Completions</p>
                <p className="text-sm text-muted-foreground font-mono">
                  POST /chat/completions
                </p>
              </div>

              <div>
                <p className="font-medium">Model Info</p>
                <p className="text-sm text-muted-foreground font-mono">
                  GET /models
                </p>
              </div>

              <div>
                <p className="font-medium">Usage Stats</p>
                <p className="text-sm text-muted-foreground font-mono">
                  GET /usage
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="usage" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-4 w-4" />
                Usage Statistics
              </CardTitle>
              <CardDescription>
                Monitor your GLM-4.5 service usage
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {service?.usage ? (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Requests</p>
                    <p className="text-2xl font-bold">{service.usage.requests.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Total Tokens</p>
                    <p className="text-2xl font-bold">{service.usage.tokens.toLocaleString()}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm text-muted-foreground">Last Used</p>
                    <p className="font-medium">{service.usage.lastUsed}</p>
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">No usage data available</p>
              )}

              <div>
                <p className="text-sm text-muted-foreground mb-2">Usage this month</p>
                <div className="w-full bg-muted rounded-full h-2">
                  <div 
                    className="bg-purple-500 h-2 rounded-full" 
                    style={{ width: `${Math.min(((service?.usage.requests || 0) / 10000) * 100, 100)}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {((service?.usage.requests || 0) / 10000 * 100).toFixed(1)}% of monthly limit
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Actions */}
      <div className="flex justify-end gap-2">
        <Button
          variant="outline"
          onClick={handleTest}
          disabled={isTesting || !config.apiKey}
        >
          {isTesting ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Testing...
            </>
          ) : (
            <>
              <Zap className="h-4 w-4 mr-2" />
              Test Connection
            </>
          )}
        </Button>
        
        <Button onClick={handleSave} disabled={isSaving || !config.apiKey}>
          {isSaving ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            "Save Configuration"
          )}
        </Button>
      </div>
    </div>
  )
}