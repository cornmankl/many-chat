"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
    Bot,
    MessageSquare,
    Brain,
    Activity,
    TrendingUp,
    Users,
    Zap,
    AlertCircle,
    CheckCircle,
    Clock,
    BarChart3,
    PieChart,
    LineChart,
    RefreshCw,
    Settings,
    Plus,
    ArrowUpRight,
    ArrowDownRight,
    MoreHorizontal
} from "lucide-react"
import { cn } from "@/lib/utils"

interface DashboardStats {
    totalBots: number
    activeBots: number
    totalMessages: number
    totalConversations: number
    activeConversations: number
    aiServices: number
    activeAIServices: number
    systemHealth: 'healthy' | 'warning' | 'critical'
    avgResponseTime: number
    uptime: number
    messageGrowth: number
    conversationGrowth: number
}

interface RecentActivity {
    id: string
    type: 'message' | 'bot' | 'ai_service' | 'system'
    title: string
    description: string
    timestamp: string
    status: 'success' | 'warning' | 'error'
}

interface TopPerformer {
    id: string
    name: string
    type: 'bot' | 'ai_service'
    metric: string
    value: number
    change: number
}

export function DashboardSection() {
    const [stats, setStats] = useState<DashboardStats>({
        totalBots: 5,
        activeBots: 3,
        totalMessages: 1247,
        totalConversations: 423,
        activeConversations: 28,
        aiServices: 3,
        activeAIServices: 2,
        systemHealth: 'healthy',
        avgResponseTime: 1.2,
        uptime: 99.8,
        messageGrowth: 12.5,
        conversationGrowth: 8.3
    })

    const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([
        {
            id: '1',
            type: 'message',
            title: 'High message volume detected',
            description: 'Processing 50+ messages in queue',
            timestamp: '2 minutes ago',
            status: 'warning'
        },
        {
            id: '2',
            type: 'bot',
            title: 'Bot "Support Assistant" activated',
            description: 'Successfully connected to WhatsApp',
            timestamp: '5 minutes ago',
            status: 'success'
        },
        {
            id: '3',
            type: 'ai_service',
            title: 'AI service response time increased',
            description: 'GPT-4 service experiencing slight delay',
            timestamp: '10 minutes ago',
            status: 'warning'
        },
        {
            id: '4',
            type: 'system',
            title: 'System backup completed',
            description: 'Daily backup successfully stored',
            timestamp: '1 hour ago',
            status: 'success'
        },
        {
            id: '5',
            type: 'message',
            title: 'New conversation started',
            description: 'Customer inquiry about product pricing',
            timestamp: '2 hours ago',
            status: 'success'
        }
    ])

    const [topPerformers, setTopPerformers] = useState<TopPerformer[]>([
        {
            id: '1',
            name: 'Support Assistant',
            type: 'bot',
            metric: 'Messages Handled',
            value: 456,
            change: 15.2
        },
        {
            id: '2',
            name: 'GPT-4 Service',
            type: 'ai_service',
            metric: 'Response Quality',
            value: 94.5,
            change: 3.1
        },
        {
            id: '3',
            name: 'Sales Bot',
            type: 'bot',
            metric: 'Conversion Rate',
            value: 23.8,
            change: -2.4
        }
    ])

    const [isRefreshing, setIsRefreshing] = useState(false)

    useEffect(() => {
        // Simulate real-time updates
        const interval = setInterval(() => {
            setStats(prev => ({
                ...prev,
                totalMessages: prev.totalMessages + Math.floor(Math.random() * 5),
                avgResponseTime: Math.max(0.5, prev.avgResponseTime + (Math.random() - 0.5) * 0.2)
            }))
        }, 5000)

        return () => clearInterval(interval)
    }, [])

    const handleRefresh = async () => {
        setIsRefreshing(true)
        // Simulate API call
        await new Promise(resolve => setTimeout(resolve, 1000))
        setIsRefreshing(false)
    }

    const getActivityIcon = (type: string) => {
        switch (type) {
            case 'message':
                return <MessageSquare className="h-4 w-4" />
            case 'bot':
                return <Bot className="h-4 w-4" />
            case 'ai_service':
                return <Brain className="h-4 w-4" />
            case 'system':
                return <Activity className="h-4 w-4" />
            default:
                return <AlertCircle className="h-4 w-4" />
        }
    }

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'success':
                return 'text-green-500'
            case 'warning':
                return 'text-yellow-500'
            case 'error':
                return 'text-red-500'
            default:
                return 'text-gray-500'
        }
    }

    const getHealthColor = (health: string) => {
        switch (health) {
            case 'healthy':
                return 'text-green-500 bg-green-50 border-green-200'
            case 'warning':
                return 'text-yellow-500 bg-yellow-50 border-yellow-200'
            case 'critical':
                return 'text-red-500 bg-red-50 border-red-200'
            default:
                return 'text-gray-500 bg-gray-50 border-gray-200'
        }
    }

    const getPerformerIcon = (type: string) => {
        return type === 'bot' ? <Bot className="h-4 w-4" /> : <Brain className="h-4 w-4" />
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold">Dashboard</h1>
                    <p className="text-muted-foreground">WhatsApp Hybrid Bot System Overview</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm">
                        <Settings className="h-4 w-4 mr-2" />
                        Settings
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

            {/* System Health Banner */}
            <Card className={cn("border-l-4", getHealthColor(stats.systemHealth))}>
                <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                            {stats.systemHealth === 'healthy' ? (
                                <CheckCircle className="h-5 w-5 text-green-500" />
                            ) : stats.systemHealth === 'warning' ? (
                                <AlertCircle className="h-5 w-5 text-yellow-500" />
                            ) : (
                                <AlertCircle className="h-5 w-5 text-red-500" />
                            )}
                            <div>
                                <p className="font-medium">
                                    System Status: {stats.systemHealth.charAt(0).toUpperCase() + stats.systemHealth.slice(1)}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                    Uptime: {stats.uptime}% | Avg Response: {stats.avgResponseTime}s
                                </p>
                            </div>
                        </div>
                        <Badge variant={stats.systemHealth === 'healthy' ? 'default' : 'secondary'}>
                            {stats.systemHealth === 'healthy' ? 'All Systems Operational' : 'Attention Required'}
                        </Badge>
                    </div>
                </CardContent>
            </Card>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Bots</CardTitle>
                        <Bot className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalBots}</div>
                        <p className="text-xs text-muted-foreground">
                            {stats.activeBots} active
                        </p>
                        <Progress value={(stats.activeBots / stats.totalBots) * 100} className="mt-2" />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Messages</CardTitle>
                        <MessageSquare className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalMessages.toLocaleString()}</div>
                        <div className="flex items-center text-xs text-muted-foreground">
                            <ArrowUpRight className="h-3 w-3 mr-1 text-green-500" />
                            <span className="text-green-500">+{stats.messageGrowth}%</span> from last hour
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Conversations</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalConversations}</div>
                        <div className="flex items-center text-xs text-muted-foreground">
                            <ArrowUpRight className="h-3 w-3 mr-1 text-green-500" />
                            <span className="text-green-500">+{stats.conversationGrowth}%</span> growth
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                            {stats.activeConversations} active now
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">AI Services</CardTitle>
                        <Brain className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.aiServices}</div>
                        <p className="text-xs text-muted-foreground">
                            {stats.activeAIServices} active
                        </p>
                        <div className="flex items-center pt-2">
                            <Zap className="h-4 w-4 text-yellow-500 mr-1" />
                            <span className="text-xs text-yellow-500">Optimal</span>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Main Content Tabs */}
            <Tabs defaultValue="overview" className="space-y-4">
                <TabsList>
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="activity">Activity</TabsTrigger>
                    <TabsTrigger value="performers">Top Performers</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-4">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Quick Actions</CardTitle>
                                <CardDescription>
                                    Common tasks and shortcuts
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <Button variant="outline" className="w-full justify-start">
                                    <Plus className="h-4 w-4 mr-2" />
                                    Create New Bot
                                </Button>
                                <Button variant="outline" className="w-full justify-start">
                                    <MessageSquare className="h-4 w-4 mr-2" />
                                    View Active Conversations
                                </Button>
                                <Button variant="outline" className="w-full justify-start">
                                    <Brain className="h-4 w-4 mr-2" />
                                    Configure AI Services
                                </Button>
                                <Button variant="outline" className="w-full justify-start">
                                    <BarChart3 className="h-4 w-4 mr-2" />
                                    Generate Report
                                </Button>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>System Resources</CardTitle>
                                <CardDescription>
                                    Current resource utilization
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div>
                                    <div className="flex justify-between text-sm">
                                        <span>CPU Usage</span>
                                        <span>45%</span>
                                    </div>
                                    <Progress value={45} className="mt-1" />
                                </div>
                                <div>
                                    <div className="flex justify-between text-sm">
                                        <span>Memory</span>
                                        <span>62%</span>
                                    </div>
                                    <Progress value={62} className="mt-1" />
                                </div>
                                <div>
                                    <div className="flex justify-between text-sm">
                                        <span>Queue Processing</span>
                                        <span>78%</span>
                                    </div>
                                    <Progress value={78} className="mt-1" />
                                </div>
                                <div>
                                    <div className="flex justify-between text-sm">
                                        <span>Database Connections</span>
                                        <span>12/20</span>
                                    </div>
                                    <Progress value={60} className="mt-1" />
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>

                <TabsContent value="activity" className="space-y-4">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <div>
                                <CardTitle>Recent Activity</CardTitle>
                                <CardDescription>
                                    Latest system events and notifications
                                </CardDescription>
                            </div>
                            <Button variant="ghost" size="sm">
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {recentActivity.map((activity) => (
                                    <div key={activity.id} className="flex items-start space-x-3">
                                        <div className={cn("mt-0.5", getStatusColor(activity.status))}>
                                            {getActivityIcon(activity.type)}
                                        </div>
                                        <div className="flex-1 space-y-1">
                                            <p className="text-sm font-medium">{activity.title}</p>
                                            <p className="text-sm text-muted-foreground">{activity.description}</p>
                                            <div className="flex items-center space-x-2">
                                                <Clock className="h-3 w-3 text-muted-foreground" />
                                                <span className="text-xs text-muted-foreground">{activity.timestamp}</span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="performers" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Top Performers</CardTitle>
                            <CardDescription>
                                Best performing bots and AI services
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {topPerformers.map((performer) => (
                                    <div key={performer.id} className="flex items-center justify-between p-4 border rounded-lg">
                                        <div className="flex items-center space-x-3">
                                            <div className="p-2 bg-muted rounded-md">
                                                {getPerformerIcon(performer.type)}
                                            </div>
                                            <div>
                                                <p className="font-medium">{performer.name}</p>
                                                <p className="text-sm text-muted-foreground">{performer.metric}</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-medium">{performer.value}</p>
                                            <div className={cn(
                                                "flex items-center text-xs",
                                                performer.change > 0 ? "text-green-500" : "text-red-500"
                                            )}>
                                                {performer.change > 0 ? (
                                                    <ArrowUpRight className="h-3 w-3 mr-1" />
                                                ) : (
                                                    <ArrowDownRight className="h-3 w-3 mr-1" />
                                                )}
                                                {Math.abs(performer.change)}%
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    )
}
