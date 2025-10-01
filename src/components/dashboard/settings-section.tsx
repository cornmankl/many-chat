"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Slider } from "@/components/ui/slider"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
    Settings,
    User,
    Bell,
    Shield,
    Database,
    Globe,
    Smartphone,
    Mail,
    Key,
    Lock,
    Unlock,
    Eye,
    EyeOff,
    Save,
    RefreshCw,
    Download,
    Upload,
    Trash2,
    Plus,
    Minus,
    Check,
    X,
    AlertTriangle,
    Info,
    HelpCircle,
    Zap,
    Wifi,
    WifiOff,
    Monitor,
    Moon,
    Sun,
    Palette,
    Type,
    Volume2,
    VolumeX,
    Mic,
    MicOff,
    Video,
    VideoOff,
    Camera,
    CameraOff,
    MessageSquare,
    MessageCircle,
    Phone,
    PhoneOff,
    MapPin,
    Calendar,
    Clock,
    Timer,
    TimerOff,
    TimerReset,
    Hourglass,
    HourglassEmpty,
    HourglassHalf,
    HourglassFull,
    Stopwatch,
    StopwatchOff,
    BarChart3,
    LineChart,
    PieChart,
    Activity,
    TrendingUp,
    TrendingDown,
    Minus,
    ChevronDown,
    ChevronUp,
    ChevronLeft,
    ChevronRight,
    MoreVertical,
    MoreHorizontal,
    Copy,
    Clipboard,
    FileText,
    File,
    Folder,
    FolderOpen,
    Archive,
    DownloadCloud,
    UploadCloud,
    Cloud,
    CloudOff,
    CloudRain,
    CloudSnow,
    CloudDrizzle,
    CloudLightning,
    Sun,
    Sunrise,
    Sunset,
    Moon,
    Stars,
    CloudMoon,
    CloudSun,
    Wind,
    Droplets,
    Thermometer,
    ThermometerSun,
    ThermometerSnowflake,
    Gauge,
    TachometerAlt,
    Speedometer,
    Compass,
    Navigation,
    Map,
    MapPin,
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
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface UserSettings {
    profile: {
        name: string
        email: string
        avatar: string
        phone: string
        timezone: string
        language: string
        dateFormat: string
        timeFormat: string
    }
    notifications: {
        email: boolean
        push: boolean
        sms: boolean
        desktop: boolean
        sound: boolean
        vibration: boolean
        frequency: string
        quietHours: {
            enabled: boolean
            start: string
            end: string
        }
    }
    appearance: {
        theme: "light" | "dark" | "system"
        accentColor: string
        fontSize: string
        fontFamily: string
        sidebarCollapsed: boolean
        compactMode: boolean
        showAnimations: boolean
        highContrast: boolean
    }
    privacy: {
        profileVisibility: string
        activityStatus: boolean
        readReceipts: boolean
        lastSeen: boolean
        onlineStatus: boolean
        twoFactorAuth: boolean
        sessionTimeout: number
        dataSharing: boolean
        analytics: boolean
    }
    security: {
        currentPassword: string
        newPassword: string
        confirmPassword: string
        apiKey: string
        apiSecret: string
        webhookSecret: string
        encryptionKey: string
        sessionDuration: string
        ipWhitelist: string[]
        allowedOrigins: string[]
    }
    api: {
        timeout: number
        retries: number
        rateLimit: number
        batchSize: number
        compression: boolean
        caching: boolean
        logging: boolean
        debugMode: boolean
    }
    integrations: {
        whatsapp: {
            enabled: boolean
            phoneNumber: string
            webhookUrl: string
            apiKey: string
            businessProfile: {
                name: string
                description: string
                email: string
                address: string
                website: string
            }
        }
        manychat: {
            enabled: boolean
            apiToken: string
            pageId: string
            webhookUrl: string
        }
        ai: {
            provider: string
            model: string
            apiKey: string
            temperature: number
            maxTokens: number
        }
    }
    backup: {
        autoBackup: boolean
        frequency: string
        retention: number
        location: string
        encryption: boolean
        compression: boolean
        lastBackup: string
        nextBackup: string
    }
}

export function SettingsSection() {
    const [activeTab, setActiveTab] = useState("profile")
    const [isLoading, setIsLoading] = useState(false)
    const [showPassword, setShowPassword] = useState(false)
    const [showApiKey, setShowApiKey] = useState(false)
    const [showWebhookSecret, setShowWebhookSecret] = useState(false)
    const [showEncryptionKey, setShowEncryptionKey] = useState(false)
    const [isSaving, setIsSaving] = useState(false)

    const [settings, setSettings] = useState<UserSettings>({
        profile: {
            name: "Admin User",
            email: "admin@whatsapp-bot.com",
            avatar: "/avatars/01.png",
            phone: "+60123456789",
            timezone: "Asia/Kuala_Lumpur",
            language: "en",
            dateFormat: "DD/MM/YYYY",
            timeFormat: "24h"
        },
        notifications: {
            email: true,
            push: true,
            sms: false,
            desktop: true,
            sound: true,
            vibration: true,
            frequency: "important",
            quietHours: {
                enabled: false,
                start: "22:00",
                end: "08:00"
            }
        },
        appearance: {
            theme: "system",
            accentColor: "#3b82f6",
            fontSize: "medium",
            fontFamily: "inter",
            sidebarCollapsed: false,
            compactMode: false,
            showAnimations: true,
            highContrast: false
        },
        privacy: {
            profileVisibility: "public",
            activityStatus: true,
            readReceipts: true,
            lastSeen: true,
            onlineStatus: true,
            twoFactorAuth: false,
            sessionTimeout: 30,
            dataSharing: false,
            analytics: true
        },
        security: {
            currentPassword: "",
            newPassword: "",
            confirmPassword: "",
            apiKey: "sk-1234567890abcdef",
            apiSecret: "sk-secret-1234567890abcdef",
            webhookSecret: "whsec_1234567890abcdef",
            encryptionKey: "enc-1234567890abcdef",
            sessionDuration: "24h",
            ipWhitelist: ["192.168.1.0/24", "10.0.0.0/8"],
            allowedOrigins: ["https://app.example.com", "https://admin.example.com"]
        },
        api: {
            timeout: 30,
            retries: 3,
            rateLimit: 100,
            batchSize: 50,
            compression: true,
            caching: true,
            logging: true,
            debugMode: false
        },
        integrations: {
            whatsapp: {
                enabled: true,
                phoneNumber: "+60123456789",
                webhookUrl: "https://your-domain.com/api/webhook/whatsapp",
                apiKey: "wa-api-key-123456",
                businessProfile: {
                    name: "WhatsApp Bot",
                    description: "Customer service bot",
                    email: "support@example.com",
                    address: "123 Main St, City, Country",
                    website: "https://example.com"
                }
            },
            manychat: {
                enabled: true,
                apiToken: "mc-api-token-123456",
                pageId: "1234567890",
                webhookUrl: "https://your-domain.com/api/webhook/manychat"
            },
            ai: {
                provider: "openai",
                model: "gpt-4",
                apiKey: "sk-ai-api-key-123456",
                temperature: 0.7,
                maxTokens: 1000
            }
        },
        backup: {
            autoBackup: true,
            frequency: "daily",
            retention: 30,
            location: "cloud",
            encryption: true,
            compression: true,
            lastBackup: "2024-01-15 02:00:00",
            nextBackup: "2024-01-16 02:00:00"
        }
    })

    useEffect(() => {
        // Load settings from localStorage or API
        const savedSettings = localStorage.getItem("user-settings")
        if (savedSettings) {
            try {
                const parsedSettings = JSON.parse(savedSettings)
                setSettings(prevSettings => ({ ...prevSettings, ...parsedSettings }))
            } catch (error) {
                console.error("Failed to parse saved settings:", error)
            }
        }
    }, [])

    const handleSaveSettings = async () => {
        setIsSaving(true)
        try {
            // Save to localStorage
            localStorage.setItem("user-settings", JSON.stringify(settings))

            // Simulate API call
            await new Promise(resolve => setTimeout(resolve, 1000))

            toast.success("Settings saved successfully")
        } catch (error) {
            toast.error("Failed to save settings")
            console.error("Error saving settings:", error)
        } finally {
            setIsSaving(false)
        }
    }

    const handleResetSettings = () => {
        if (confirm("Are you sure you want to reset all settings to default values?")) {
            // Reset to default values
            setSettings({
                profile: {
                    name: "Admin User",
                    email: "admin@whatsapp-bot.com",
                    avatar: "/avatars/01.png",
                    phone: "+60123456789",
                    timezone: "Asia/Kuala_Lumpur",
                    language: "en",
                    dateFormat: "DD/MM/YYYY",
                    timeFormat: "24h"
                },
                notifications: {
                    email: true,
                    push: true,
                    sms: false,
                    desktop: true,
                    sound: true,
                    vibration: true,
                    frequency: "important",
                    quietHours: {
                        enabled: false,
                        start: "22:00",
                        end: "08:00"
                    }
                },
                appearance: {
                    theme: "system",
                    accentColor: "#3b82f6",
                    fontSize: "medium",
                    fontFamily: "inter",
                    sidebarCollapsed: false,
                    compactMode: false,
                    showAnimations: true,
                    highContrast: false
                },
                privacy: {
                    profileVisibility: "public",
                    activityStatus: true,
                    readReceipts: true,
                    lastSeen: true,
                    onlineStatus: true,
                    twoFactorAuth: false,
                    sessionTimeout: 30,
                    dataSharing: false,
                    analytics: true
                },
                security: {
                    currentPassword: "",
                    newPassword: "",
                    confirmPassword: "",
                    apiKey: "sk-1234567890abcdef",
                    apiSecret: "sk-secret-1234567890abcdef",
                    webhookSecret: "whsec_1234567890abcdef",
                    encryptionKey: "enc-1234567890abcdef",
                    sessionDuration: "24h",
                    ipWhitelist: ["192.168.1.0/24", "10.0.0.0/8"],
                    allowedOrigins: ["https://app.example.com", "https://admin.example.com"]
                },
                api: {
                    timeout: 30,
                    retries: 3,
                    rateLimit: 100,
                    batchSize: 50,
                    compression: true,
                    caching: true,
                    logging: true,
                    debugMode: false
                },
                integrations: {
                    whatsapp: {
                        enabled: true,
                        phoneNumber: "+60123456789",
                        webhookUrl: "https://your-domain.com/api/webhook/whatsapp",
                        apiKey: "wa-api-key-123456",
                        businessProfile: {
                            name: "WhatsApp Bot",
                            description: "Customer service bot",
                            email: "support@example.com",
                            address: "123 Main St, City, Country",
                            website: "https://example.com"
                        }
                    },
                    manychat: {
                        enabled: true,
                        apiToken: "mc-api-token-123456",
                        pageId: "1234567890",
                        webhookUrl: "https://your-domain.com/api/webhook/manychat"
                    },
                    ai: {
                        provider: "openai",
                        model: "gpt-4",
                        apiKey: "sk-ai-api-key-123456",
                        temperature: 0.7,
                        maxTokens: 1000
                    }
                },
                backup: {
                    autoBackup: true,
                    frequency: "daily",
                    retention: 30,
                    location: "cloud",
                    encryption: true,
                    compression: true,
                    lastBackup: "2024-01-15 02:00:00",
                    nextBackup: "2024-01-16 02:00:00"
                }
            })
            toast.success("Settings reset to default values")
        }
    }

    const handleExportSettings = () => {
        const dataStr = JSON.stringify(settings, null, 2)
        const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr)

        const exportFileDefaultName = `settings-${new Date().toISOString().split('T')[0]}.json`

        const linkElement = document.createElement('a')
        linkElement.setAttribute('href', dataUri)
        linkElement.setAttribute('download', exportFileDefaultName)
        linkElement.click()

        toast.success("Settings exported successfully")
    }

    const handleImportSettings = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        if (!file) return

        const reader = new FileReader()
        reader.onload = (e) => {
            try {
                const importedSettings = JSON.parse(e.target?.result as string)
                setSettings(prevSettings => ({ ...prevSettings, ...importedSettings }))
                toast.success("Settings imported successfully")
            } catch (error) {
                toast.error("Failed to import settings")
                console.error("Error importing settings:", error)
            }
        }
        reader.readAsText(file)
    }

    const handleTestConnection = async (service: string) => {
        setIsLoading(true)
        try {
            // Simulate API call
            await new Promise(resolve => setTimeout(resolve, 2000))
            toast.success(`${service} connection test successful`)
        } catch (error) {
            toast.error(`${service} connection test failed`)
        } finally {
            setIsLoading(false)
        }
    }

    const handleBackupNow = async () => {
        setIsLoading(true)
        try {
            // Simulate API call
            await new Promise(resolve => setTimeout(resolve, 3000))
            setSettings(prevSettings => ({
                ...prevSettings,
                backup: {
                    ...prevSettings.backup,
                    lastBackup: new Date().toISOString(),
                    nextBackup: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
                }
            }))
            toast.success("Backup completed successfully")
        } catch (error) {
            toast.error("Backup failed")
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold">Settings</h1>
                    <p className="text-muted-foreground">Manage your account and application preferences</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={handleExportSettings}>
                        <Download className="h-4 w-4 mr-2" />
                        Export
                    </Button>
                    <Button variant="outline" asChild>
                        <label className="cursor-pointer">
                            <Upload className="h-4 w-4 mr-2" />
                            Import
                            <input
                                type="file"
                                accept=".json"
                                className="hidden"
                                onChange={handleImportSettings}
                            />
                        </label>
                    </Button>
                    <Button variant="outline" onClick={handleResetSettings}>
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Reset
                    </Button>
                    <Button onClick={handleSaveSettings} disabled={isSaving}>
                        <Save className="h-4 w-4 mr-2" />
                        {isSaving ? "Saving..." : "Save Changes"}
                    </Button>
                </div>
            </div>

            {/* Settings Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
                <TabsList className="grid w-full grid-cols-6">
                    <TabsTrigger value="profile" className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        Profile
                    </TabsTrigger>
                    <TabsTrigger value="notifications" className="flex items-center gap-2">
                        <Bell className="h-4 w-4" />
                        Notifications
                    </TabsTrigger>
                    <TabsTrigger value="appearance" className="flex items-center gap-2">
                        <Palette className="h-4 w-4" />
                        Appearance
                    </TabsTrigger>
                    <TabsTrigger value="privacy" className="flex items-center gap-2">
                        <Shield className="h-4 w-4" />
                        Privacy
                    </TabsTrigger>
                    <TabsTrigger value="security" className="flex items-center gap-2">
                        <Lock className="h-4 w-4" />
                        Security
                    </TabsTrigger>
                    <TabsTrigger value="integrations" className="flex items-center gap-2">
                        <Globe className="h-4 w-4" />
                        Integrations
                    </TabsTrigger>
                </TabsList>

                {/* Profile Tab */}
                <TabsContent value="profile" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Profile Information</CardTitle>
                            <CardDescription>Update your personal information and preferences</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="name">Full Name</Label>
                                    <Input
                                        id="name"
                                        value={settings.profile.name}
                                        onChange={(e) => setSettings(prev => ({
                                            ...prev,
                                            profile: { ...prev.profile, name: e.target.value }
                                        }))}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="email">Email Address</Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        value={settings.profile.email}
                                        onChange={(e) => setSettings(prev => ({
                                            ...prev,
                                            profile: { ...prev.profile, email: e.target.value }
                                        }))}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="phone">Phone Number</Label>
                                    <Input
                                        id="phone"
                                        value={settings.profile.phone}
                                        onChange={(e) => setSettings(prev => ({
                                            ...prev,
                                            profile: { ...prev.profile, phone: e.target.value }
                                        }))}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="timezone">Timezone</Label>
                                    <Select
                                        value={settings.profile.timezone}
                                        onValueChange={(value) => setSettings(prev => ({
                                            ...prev,
                                            profile: { ...prev.profile, timezone: value }
                                        }))}
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Asia/Kuala_Lumpur">Asia/Kuala Lumpur</SelectItem>
                                            <SelectItem value="America/New_York">America/New York</SelectItem>
                                            <SelectItem value="Europe/London">Europe/London</SelectItem>
                                            <SelectItem value="Asia/Tokyo">Asia/Tokyo</SelectItem>
                                            <SelectItem value="Australia/Sydney">Australia/Sydney</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="language">Language</Label>
                                    <Select
                                        value={settings.profile.language}
                                        onValueChange={(value) => setSettings(prev => ({
                                            ...prev,
                                            profile: { ...prev.profile, language: value }
                                        }))}
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="en">English</SelectItem>
                                            <SelectItem value="ms">Bahasa Melayu</SelectItem>
                                            <SelectItem value="zh">中文</SelectItem>
                                            <SelectItem value="ja">日本語</SelectItem>
                                            <SelectItem value="ko">한국어</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="dateFormat">Date Format</Label>
                                    <Select
                                        value={settings.profile.dateFormat}
                                        onValueChange={(value) => setSettings(prev => ({
                                            ...prev,
                                            profile: { ...prev.profile, dateFormat: value }
                                        }))}
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="DD/MM/YYYY">DD/MM/YYYY</SelectItem>
                                            <SelectItem value="MM/DD/YYYY">MM/DD/YYYY</SelectItem>
                                            <SelectItem value="YYYY-MM-DD">YYYY-MM-DD</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="timeFormat">Time Format</Label>
                                    <Select
                                        value={settings.profile.timeFormat}
                                        onValueChange={(value) => setSettings(prev => ({
                                            ...prev,
                                            profile: { ...prev.profile, timeFormat: value }
                                        }))}
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="12h">12-hour</SelectItem>
                                            <SelectItem value="24h">24-hour</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Notifications Tab */}
                <TabsContent value="notifications" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Notification Preferences</CardTitle>
                            <CardDescription>Choose how you want to receive notifications</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <Label>Email Notifications</Label>
                                        <p className="text-sm text-muted-foreground">Receive notifications via email</p>
                                    </div>
                                    <Switch
                                        checked={settings.notifications.email}
                                        onCheckedChange={(checked) => setSettings(prev => ({
                                            ...prev,
                                            notifications: { ...prev.notifications, email: checked }
                                        }))}
                                    />
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <Label>Push Notifications</Label>
                                        <p className="text-sm text-muted-foreground">Receive push notifications in browser</p>
                                    </div>
                                    <Switch
                                        checked={settings.notifications.push}
                                        onCheckedChange={(checked) => setSettings(prev => ({
                                            ...prev,
                                            notifications: { ...prev.notifications, push: checked }
                                        }))}
                                    />
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <Label>SMS Notifications</Label>
                                        <p className="text-sm text-muted-foreground">Receive notifications via SMS</p>
                                    </div>
                                    <Switch
                                        checked={settings.notifications.sms}
                                        onCheckedChange={(checked) => setSettings(prev => ({
                                            ...prev,
                                            notifications: { ...prev.notifications, sms: checked }
                                        }))}
                                    />
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <Label>Desktop Notifications</Label>
                                        <p className="text-sm text-muted-foreground">Show desktop notifications</p>
                                    </div>
                                    <Switch
                                        checked={settings.notifications.desktop}
                                        onCheckedChange={(checked) => setSettings(prev => ({
                                            ...prev,
                                            notifications: { ...prev.notifications, desktop: checked }
                                        }))}
                                    />
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <Label>Sound</Label>
                                        <p className="text-sm text-muted-foreground">Play sound for notifications</p>
                                    </div>
                                    <Switch
                                        checked={settings.notifications.sound}
                                        onCheckedChange={(checked) => setSettings(prev => ({
                                            ...prev,
                                            notifications: { ...prev.notifications, sound: checked }
                                        }))}
                                    />
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <Label>Vibration</Label>
                                        <p className="text-sm text-muted-foreground">Vibrate for notifications (mobile)</p>
                                    </div>
                                    <Switch
                                        checked={settings.notifications.vibration}
                                        onCheckedChange={(checked) => setSettings(prev => ({
                                            ...prev,
                                            notifications: { ...prev.notifications, vibration: checked }
                                        }))}
                                    />
                                </div>
                            </div>

                            <Separator />

                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <Label>Notification Frequency</Label>
                                    <Select
                                        value={settings.notifications.frequency}
                                        onValueChange={(value) => setSettings(prev => ({
                                            ...prev,
                                            notifications: { ...prev.notifications, frequency: value }
                                        }))}
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All notifications</SelectItem>
                                            <SelectItem value="important">Important only</SelectItem>
                                            <SelectItem value="urgent">Urgent only</SelectItem>
                                            <SelectItem value="none">None</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <Label>Quiet Hours</Label>
                                        <p className="text-sm text-muted-foreground">Disable notifications during specific hours</p>
                                    </div>
                                    <Switch
                                        checked={settings.notifications.quietHours.enabled}
                                        onCheckedChange={(checked) => setSettings(prev => ({
                                            ...prev,
                                            notifications: {
                                                ...prev.notifications,
                                                quietHours: { ...prev.notifications.quietHours, enabled: checked }
                                            }
                                        }))}
                                    />
                                </div>

                                {settings.notifications.quietHours.enabled && (
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="quiet-start">Start Time</Label>
                                            <Input
                                                id="quiet-start"
                                                type="time"
                                                value={settings.notifications.quietHours.start}
                                                onChange={(e) => setSettings(prev => ({
                                                    ...prev,
                                                    notifications: {
                                                        ...prev.notifications,
                                                        quietHours: { ...prev.notifications.quietHours, start: e.target.value }
                                                    }
                                                }))}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="quiet-end">End Time</Label>
                                            <Input
                                                id="quiet-end"
                                                type="time"
                                                value={settings.notifications.quietHours.end}
                                                onChange={(e) => setSettings(prev => ({
                                                    ...prev,
                                                    notifications: {
                                                        ...prev.notifications,
                                                        quietHours: { ...prev.notifications.quietHours, end: e.target.value }
                                                    }
                                                }))}
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Appearance Tab */}
                <TabsContent value="appearance" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Appearance Settings</CardTitle>
                            <CardDescription>Customize the look and feel of your dashboard</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Theme</Label>
                                    <Select
                                        value={settings.appearance.theme}
                                        onValueChange={(value) => setSettings(prev => ({
                                            ...prev,
                                            appearance: { ...prev.appearance, theme: value as "light" | "dark" | "system" }
                                        }))}
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="light">Light</SelectItem>
                                            <SelectItem value="dark">Dark</SelectItem>
                                            <SelectItem value="system">System</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Font Size</Label>
                                    <Select
                                        value={settings.appearance.fontSize}
                                        onValueChange={(value) => setSettings(prev => ({
                                            ...prev,
                                            appearance: { ...prev.appearance, fontSize: value }
                                        }))}
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="small">Small</SelectItem>
                                            <SelectItem value="medium">Medium</SelectItem>
                                            <SelectItem value="large">Large</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Font Family</Label>
                                    <Select
                                        value={settings.appearance.fontFamily}
                                        onValueChange={(value) => setSettings(prev => ({
                                            ...prev,
                                            appearance: { ...prev.appearance, fontFamily: value }
                                        }))}
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="inter">Inter</SelectItem>
                                            <SelectItem value="roboto">Roboto</SelectItem>
                                            <SelectItem value="open-sans">Open Sans</SelectItem>
                                            <SelectItem value="lato">Lato</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Accent Color</Label>
                                    <div className="flex items-center gap-2">
                                        <Input
                                            type="color"
                                            value={settings.appearance.accentColor}
                                            onChange={(e) => setSettings(prev => ({
                                                ...prev,
                                                appearance: { ...prev.appearance, accentColor: e.target.value }
                                            }))}
                                            className="w-12 h-12 p-1 border rounded"
                                        />
                                        <Input
                                            value={settings.appearance.accentColor}
                                            onChange={(e) => setSettings(prev => ({
                                                ...prev,
                                                appearance: { ...prev.appearance, accentColor: e.target.value }
                                            }))}
                                            placeholder="#3b82f6"
                                        />
                                    </div>
                                </div>
                            </div>

                            <Separator />

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <Label>Sidebar Collapsed</Label>
                                        <p className="text-sm text-muted-foreground">Collapse sidebar by default</p>
                                    </div>
                                    <Switch
                                        checked={settings.appearance.sidebarCollapsed}
                                        onCheckedChange={(checked) => setSettings(prev => ({
                                            ...prev,
                                            appearance: { ...prev.appearance, sidebarCollapsed: checked }
                                        }))}
                                    />
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <Label>Compact Mode</Label>
                                        <p className="text-sm text-muted-foreground">Use compact layout</p>
                                    </div>
                                    <Switch
                                        checked={settings.appearance.compactMode}
                                        onCheckedChange={(checked) => setSettings(prev => ({
                                            ...prev,
                                            appearance: { ...prev.appearance, compactMode: checked }
                                        }))}
                                    />
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <Label>Show Animations</Label>
                                        <p className="text-sm text-muted-foreground">Enable UI animations</p>
                                    </div>
                                    <Switch
                                        checked={settings.appearance.showAnimations}
                                        onCheckedChange={(checked) => setSettings(prev => ({
                                            ...prev,
                                            appearance: { ...prev.appearance, showAnimations: checked }
                                        }))}
                                    />
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <Label>High Contrast</Label>
                                        <p className="text-sm text-muted-foreground">Increase contrast for better visibility</p>
                                    </div>
                                    <Switch
                                        checked={settings.appearance.highContrast}
                                        onCheckedChange={(checked) => setSettings(prev => ({
                                            ...prev,
                                            appearance: { ...prev.appearance, highContrast: checked }
                                        }))}
                                    />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Privacy Tab */}
                <TabsContent value="privacy" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Privacy Settings</CardTitle>
                            <CardDescription>Control your privacy and data sharing preferences</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Profile Visibility</Label>
                                    <Select
                                        value={settings.privacy.profileVisibility}
                                        onValueChange={(value) => setSettings(prev => ({
                                            ...prev,
                                            privacy: { ...prev.privacy, profileVisibility: value }
                                        }))}
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="public">Public</SelectItem>
                                            <SelectItem value="private">Private</SelectItem>
                                            <SelectItem value="friends">Friends Only</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Session Timeout (minutes)</Label>
                                    <Slider
                                        value={[settings.privacy.sessionTimeout]}
                                        onValueChange={(value) => setSettings(prev => ({
                                            ...prev,
                                            privacy: { ...prev.privacy, sessionTimeout: value[0] }
                                        }))}
                                        max={120}
                                        min={5}
                                        step={5}
                                        className="w-full"
                                    />
                                    <div className="flex justify-between text-xs text-muted-foreground">
                                        <span>5 min</span>
                                        <span>{settings.privacy.sessionTimeout} min</span>
                                        <span>120 min</span>
                                    </div>
                                </div>
                            </div>

                            <Separator />

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <Label>Activity Status</Label>
                                        <p className="text-sm text-muted-foreground">Show when you're active</p>
                                    </div>
                                    <Switch
                                        checked={settings.privacy.activityStatus}
                                        onCheckedChange={(checked) => setSettings(prev => ({
                                            ...prev,
                                            privacy: { ...prev.privacy, activityStatus: checked }
                                        }))}
                                    />
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <Label>Read Receipts</Label>
                                        <p className="text-sm text-muted-foreground">Show when you've read messages</p>
                                    </div>
                                    <Switch
                                        checked={settings.privacy.readReceipts}
                                        onCheckedChange={(checked) => setSettings(prev => ({
                                            ...prev,
                                            privacy: { ...prev.privacy, readReceipts: checked }
                                        }))}
                                    />
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <Label>Last Seen</Label>
                                        <p className="text-sm text-muted-foreground">Show when you were last online</p>
                                    </div>
                                    <Switch
                                        checked={settings.privacy.lastSeen}
                                        onCheckedChange={(checked) => setSettings(prev => ({
                                            ...prev,
                                            privacy: { ...prev.privacy, lastSeen: checked }
                                        }))}
                                    />
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <Label>Online Status</Label>
                                        <p className="text-sm text-muted-foreground">Show when you're online</p>
                                    </div>
                                    <Switch
                                        checked={settings.privacy.onlineStatus}
                                        onCheckedChange={(checked) => setSettings(prev => ({
                                            ...prev,
                                            privacy: { ...prev.privacy, onlineStatus: checked }
                                        }))}
                                    />
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <Label>Two-Factor Authentication</Label>
                                        <p className="text-sm text-muted-foreground">Add an extra layer of security</p>
                                    </div>
                                    <Switch
                                        checked={settings.privacy.twoFactorAuth}
                                        onCheckedChange={(checked) => setSettings(prev => ({
                                            ...prev,
                                            privacy: { ...prev.privacy, twoFactorAuth: checked }
                                        }))}
                                    />
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <Label>Data Sharing</Label>
                                        <p className="text-sm text-muted-foreground">Share data with third parties</p>
                                    </div>
                                    <Switch
                                        checked={settings.privacy.dataSharing}
                                        onCheckedChange={(checked) => setSettings(prev => ({
                                            ...prev,
                                            privacy: { ...prev.privacy, dataSharing: checked }
                                        }))}
                                    />
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <Label>Analytics</Label>
                                        <p className="text-sm text-muted-foreground">Help improve our services</p>
                                    </div>
                                    <Switch
                                        checked={settings.privacy.analytics}
                                        onCheckedChange={(checked) => setSettings(prev => ({
                                            ...prev,
                                            privacy: { ...prev.privacy, analytics: checked }
                                        }))}
                                    />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Security Tab */}
                <TabsContent value="security" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Security Settings</CardTitle>
                            <CardDescription>Manage your security credentials and access controls</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-4">
                                <h3 className="text-lg font-medium">Change Password</h3>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="current-password">Current Password</Label>
                                        <Input
                                            id="current-password"
                                            type="password"
                                            value={settings.security.currentPassword}
                                            onChange={(e) => setSettings(prev => ({
                                                ...prev,
                                                security: { ...prev.security, currentPassword: e.target.value }
                                            }))}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="new-password">New Password</Label>
                                        <Input
                                            id="new-password"
                                            type="password"
                                            value={settings.security.newPassword}
                                            onChange={(e) => setSettings(prev => ({
                                                ...prev,
                                                security: { ...prev.security, newPassword: e.target.value }
                                            }))}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="confirm-password">Confirm Password</Label>
                                        <Input
                                            id="confirm-password"
                                            type="password"
                                            value={settings.security.confirmPassword}
                                            onChange={(e) => setSettings(prev => ({
                                                ...prev,
                                                security: { ...prev.security, confirmPassword: e.target.value }
                                            }))}
                                        />
                                    </div>
                                </div>
                            </div>

                            <Separator />

                            <div className="space-y-4">
                                <h3 className="text-lg font-medium">API Keys</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="api-key">API Key</Label>
                                        <div className="flex items-center gap-2">
                                            <Input
                                                id="api-key"
                                                type={showApiKey ? "text" : "password"}
                                                value={settings.security.apiKey}
                                                onChange={(e) => setSettings(prev => ({
                                                    ...prev,
                                                    security: { ...prev.security, apiKey: e.target.value }
                                                }))}
                                            />
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => setShowApiKey(!showApiKey)}
                                            >
                                                {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                            </Button>
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="api-secret">API Secret</Label>
                                        <div className="flex items-center gap-2">
                                            <Input
                                                id="api-secret"
                                                type="password"
                                                value={settings.security.apiSecret}
                                                onChange={(e) => setSettings(prev => ({
                                                    ...prev,
                                                    security: { ...prev.security, apiSecret: e.target.value }
                                                }))}
                                            />
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => {
                                                    const newSecret = "sk-secret-" + Math.random().toString(36).substring(2, 15)
                                                    setSettings(prev => ({
                                                        ...prev,
                                                        security: { ...prev.security, apiSecret: newSecret }
                                                    }))
                                                    toast.success("New API secret generated")
                                                }}
                                            >
                                                <RefreshCw className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <Separator />

                            <div className="space-y-4">
                                <h3 className="text-lg font-medium">Webhook Security</h3>
                                <div className="space-y-2">
                                    <Label htmlFor="webhook-secret">Webhook Secret</Label>
                                    <div className="flex items-center gap-2">
                                        <Input
                                            id="webhook-secret"
                                            type={showWebhookSecret ? "text" : "password"}
                                            value={settings.security.webhookSecret}
                                            onChange={(e) => setSettings(prev => ({
                                                ...prev,
                                                security: { ...prev.security, webhookSecret: e.target.value }
                                            }))}
                                        />
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setShowWebhookSecret(!showWebhookSecret)}
                                        >
                                            {showWebhookSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => {
                                                const newSecret = "whsec_" + Math.random().toString(36).substring(2, 15)
                                                setSettings(prev => ({
                                                    ...prev,
                                                    security: { ...prev.security, webhookSecret: newSecret }
                                                }))
                                                toast.success("New webhook secret generated")
                                            }}
                                        >
                                            <RefreshCw className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            </div>

                            <Separator />

                            <div className="space-y-4">
                                <h3 className="text-lg font-medium">Session Management</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label>Session Duration</Label>
                                        <Select
                                            value={settings.security.sessionDuration}
                                            onValueChange={(value) => setSettings(prev => ({
                                                ...prev,
                                                security: { ...prev.security, sessionDuration: value }
                                            }))}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="1h">1 hour</SelectItem>
                                                <SelectItem value="24h">24 hours</SelectItem>
                                                <SelectItem value="7d">7 days</SelectItem>
                                                <SelectItem value="30d">30 days</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Encryption Key</Label>
                                        <div className="flex items-center gap-2">
                                            <Input
                                                type={showEncryptionKey ? "text" : "password"}
                                                value={settings.security.encryptionKey}
                                                onChange={(e) => setSettings(prev => ({
                                                    ...prev,
                                                    security: { ...prev.security, encryptionKey: e.target.value }
                                                }))}
                                            />
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => setShowEncryptionKey(!showEncryptionKey)}
                                            >
                                                {showEncryptionKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Integrations Tab */}
                <TabsContent value="integrations" className="space-y-4">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* WhatsApp Integration */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Smartphone className="h-5 w-5" />
                                    WhatsApp Integration
                                </CardTitle>
                                <CardDescription>Configure WhatsApp Business API settings</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <Label>Enable WhatsApp</Label>
                                        <p className="text-sm text-muted-foreground">Connect WhatsApp Business API</p>
                                    </div>
                                    <Switch
                                        checked={settings.integrations.whatsapp.enabled}
                                        onCheckedChange={(checked) => setSettings(prev => ({
                                            ...prev,
                                            integrations: {
                                                ...prev.integrations,
                                                whatsapp: { ...prev.integrations.whatsapp, enabled: checked }
                                            }
                                        }))}
                                    />
                                </div>

                                {settings.integrations.whatsapp.enabled && (
                                    <div className="space-y-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="wa-phone">Phone Number</Label>
                                            <Input
                                                id="wa-phone"
                                                value={settings.integrations.whatsapp.phoneNumber}
                                                onChange={(e) => setSettings(prev => ({
                                                    ...prev,
                                                    integrations: {
                                                        ...prev.integrations,
                                                        whatsapp: { ...prev.integrations.whatsapp, phoneNumber: e.target.value }
                                                    }
                                                }))}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="wa-webhook">Webhook URL</Label>
                                            <Input
                                                id="wa-webhook"
                                                value={settings.integrations.whatsapp.webhookUrl}
                                                onChange={(e) => setSettings(prev => ({
                                                    ...prev,
                                                    integrations: {
                                                        ...prev.integrations,
                                                        whatsapp: { ...prev.integrations.whatsapp, webhookUrl: e.target.value }
                                                    }
                                                }))}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="wa-api-key">API Key</Label>
                                            <Input
                                                id="wa-api-key"
                                                type="password"
                                                value={settings.integrations.whatsapp.apiKey}
                                                onChange={(e) => setSettings(prev => ({
                                                    ...prev,
                                                    integrations: {
                                                        ...prev.integrations,
                                                        whatsapp: { ...prev.integrations.whatsapp, apiKey: e.target.value }
                                                    }
                                                }))}
                                            />
                                        </div>
                                        <Button
                                            variant="outline"
                                            onClick={() => handleTestConnection("WhatsApp")}
                                            disabled={isLoading}
                                        >
                                            {isLoading ? "Testing..." : "Test Connection"}
                                        </Button>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* ManyChat Integration */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <MessageSquare className="h-5 w-5" />
                                    ManyChat Integration
                                </CardTitle>
                                <CardDescription>Configure ManyChat API settings</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <Label>Enable ManyChat</Label>
                                        <p className="text-sm text-muted-foreground">Connect ManyChat API</p>
                                    </div>
                                    <Switch
                                        checked={settings.integrations.manychat.enabled}
                                        onCheckedChange={(checked) => setSettings(prev => ({
                                            ...prev,
                                            integrations: {
                                                ...prev.integrations,
                                                manychat: { ...prev.integrations.manychat, enabled: checked }
                                            }
                                        }))}
                                    />
                                </div>

                                {settings.integrations.manychat.enabled && (
                                    <div className="space-y-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="mc-api-token">API Token</Label>
                                            <Input
                                                id="mc-api-token"
                                                type="password"
                                                value={settings.integrations.manychat.apiToken}
                                                onChange={(e) => setSettings(prev => ({
                                                    ...prev,
                                                    integrations: {
                                                        ...prev.integrations,
                                                        manychat: { ...prev.integrations.manychat, apiToken: e.target.value }
                                                    }
                                                }))}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="mc-page-id">Page ID</Label>
                                            <Input
                                                id="mc-page-id"
                                                value={settings.integrations.manychat.pageId}
                                                onChange={(e) => setSettings(prev => ({
                                                    ...prev,
                                                    integrations: {
                                                        ...prev.integrations,
                                                        manychat: { ...prev.integrations.manychat, pageId: e.target.value }
                                                    }
                                                }))}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="mc-webhook">Webhook URL</Label>
                                            <Input
                                                id="mc-webhook"
                                                value={settings.integrations.manychat.webhookUrl}
                                                onChange={(e) => setSettings(prev => ({
                                                    ...prev,
                                                    integrations: {
                                                        ...prev.integrations,
                                                        manychat: { ...prev.integrations.manychat, webhookUrl: e.target.value }
                                                    }
                                                }))}
                                            />
                                        </div>
                                        <Button
                                            variant="outline"
                                            onClick={() => handleTestConnection("ManyChat")}
                                            disabled={isLoading}
                                        >
                                            {isLoading ? "Testing..." : "Test Connection"}
                                        </Button>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    {/* AI Services Integration */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Brain className="h-5 w-5" />
                                AI Services Integration
                            </CardTitle>
                            <CardDescription>Configure AI service settings</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>AI Provider</Label>
                                    <Select
                                        value={settings.integrations.ai.provider}
                                        onValueChange={(value) => setSettings(prev => ({
                                            ...prev,
                                            integrations: {
                                                ...prev.integrations,
                                                ai: { ...prev.integrations.ai, provider: value }
                                            }
                                        }))}
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="openai">OpenAI</SelectItem>
                                            <SelectItem value="anthropic">Anthropic</SelectItem>
                                            <SelectItem value="google">Google</SelectItem>
                                            <SelectItem value="zhipu">Zhipu AI</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Model</Label>
                                    <Select
                                        value={settings.integrations.ai.model}
                                        onValueChange={(value) => setSettings(prev => ({
                                            ...prev,
                                            integrations: {
                                                ...prev.integrations,
                                                ai: { ...prev.integrations.ai, model: value }
                                            }
                                        }))}
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="gpt-4">GPT-4</SelectItem>
                                            <SelectItem value="gpt-3.5-turbo">GPT-3.5 Turbo</SelectItem>
                                            <SelectItem value="claude-3">Claude 3</SelectItem>
                                            <SelectItem value="gemini-pro">Gemini Pro</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>API Key</Label>
                                    <Input
                                        type="password"
                                        value={settings.integrations.ai.apiKey}
                                        onChange={(e) => setSettings(prev => ({
                                            ...prev,
                                            integrations: {
                                                ...prev.integrations,
                                                ai: { ...prev.integrations.ai, apiKey: e.target.value }
                                            }
                                        }))}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Temperature</Label>
                                    <Slider
                                        value={[settings.integrations.ai.temperature]}
                                        onValueChange={(value) => setSettings(prev => ({
                                            ...prev,
                                            integrations: {
                                                ...prev.integrations,
                                                ai: { ...prev.integrations.ai, temperature: value[0] }
                                            }
                                        }))}
                                        max={2}
                                        min={0}
                                        step={0.1}
                                        className="w-full"
                                    />
                                    <div className="flex justify-between text-xs text-muted-foreground">
                                        <span>0</span>
                                        <span>{settings.integrations.ai.temperature}</span>
                                        <span>2</span>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label>Max Tokens</Label>
                                    <Slider
                                        value={[settings.integrations.ai.maxTokens]}
                                        onValueChange={(value) => setSettings(prev => ({
                                            ...prev,
                                            integrations: {
                                                ...prev.integrations,
                                                ai: { ...prev.integrations.ai, maxTokens: value[0] }
                                            }
                                        }))}
                                        max={4000}
                                        min={100}
                                        step={100}
                                        className="w-full"
                                    />
                                    <div className="flex justify-between text-xs text-muted-foreground">
                                        <span>100</span>
                                        <span>{settings.integrations.ai.maxTokens}</span>
                                        <span>4000</span>
                                    </div>
                                </div>
                            </div>
                            <Button
                                variant="outline"
                                onClick={() => handleTestConnection("AI Service")}
                                disabled={isLoading}
                            >
                                {isLoading ? "Testing..." : "Test Connection"}
                            </Button>
                        </CardContent>
                    </Card>

                    {/* Backup Settings */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Archive className="h-5 w-5" />
                                Backup Settings
                            </CardTitle>
                            <CardDescription>Configure automatic backup settings</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="space-y-0.5">
                                    <Label>Auto Backup</Label>
                                    <p className="text-sm text-muted-foreground">Enable automatic backups</p>
                                </div>
                                <Switch
                                    checked={settings.backup.autoBackup}
                                    onCheckedChange={(checked) => setSettings(prev => ({
                                        ...prev,
                                        backup: { ...prev.backup, autoBackup: checked }
                                    }))}
                                />
                            </div>

                            {settings.backup.autoBackup && (
                                <div className="space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label>Frequency</Label>
                                            <Select
                                                value={settings.backup.frequency}
                                                onValueChange={(value) => setSettings(prev => ({
                                                    ...prev,
                                                    backup: { ...prev.backup, frequency: value }
                                                }))}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="hourly">Hourly</SelectItem>
                                                    <SelectItem value="daily">Daily</SelectItem>
                                                    <SelectItem value="weekly">Weekly</SelectItem>
                                                    <SelectItem value="monthly">Monthly</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Retention (days)</Label>
                                            <Slider
                                                value={[settings.backup.retention]}
                                                onValueChange={(value) => setSettings(prev => ({
                                                    ...prev,
                                                    backup: { ...prev.backup, retention: value[0] }
                                                }))}
                                                max={365}
                                                min={7}
                                                step={1}
                                                className="w-full"
                                            />
                                            <div className="flex justify-between text-xs text-muted-foreground">
                                                <span>7</span>
                                                <span>{settings.backup.retention}</span>
                                                <span>365</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label>Location</Label>
                                            <Select
                                                value={settings.backup.location}
                                                onValueChange={(value) => setSettings(prev => ({
                                                    ...prev,
                                                    backup: { ...prev.backup, location: value }
                                                }))}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="local">Local</SelectItem>
                                                    <SelectItem value="cloud">Cloud</SelectItem>
                                                    <SelectItem value="both">Both</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <div className="space-y-0.5">
                                                <Label>Encryption</Label>
                                                <p className="text-sm text-muted-foreground">Encrypt backup files</p>
                                            </div>
                                            <Switch
                                                checked={settings.backup.encryption}
                                                onCheckedChange={(checked) => setSettings(prev => ({
                                                    ...prev,
                                                    backup: { ...prev.backup, encryption: checked }
                                                }))}
                                            />
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div className="space-y-0.5">
                                            <Label>Compression</Label>
                                            <p className="text-sm text-muted-foreground">Compress backup files</p>
                                        </div>
                                        <Switch
                                            checked={settings.backup.compression}
                                            onCheckedChange={(checked) => setSettings(prev => ({
                                                ...prev,
                                                backup: { ...prev.backup, compression: checked }
                                            }))}
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-sm font-medium">Last Backup</p>
                                                <p className="text-xs text-muted-foreground">{settings.backup.lastBackup}</p>
                                            </div>
                                            <Badge variant="outline">Completed</Badge>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-sm font-medium">Next Backup</p>
                                                <p className="text-xs text-muted-foreground">{settings.backup.nextBackup}</p>
                                            </div>
                                            <Badge variant="outline">Scheduled</Badge>
                                        </div>
                                    </div>

                                    <Button
                                        onClick={handleBackupNow}
                                        disabled={isLoading}
                                    >
                                        {isLoading ? "Backing up..." : "Backup Now"}
                                    </Button>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    )
}
