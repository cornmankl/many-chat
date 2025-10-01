"use client"

import { useState, useEffect, useRef } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import {
  MessageSquare,
  Search,
  Filter,
  Phone,
  Clock,
  Bot,
  User,
  Send,
  MoreVertical,
  Eye,
  Archive,
  Reply,
  Forward,
  Star,
  Trash2,
  Download,
  Upload,
  RefreshCw,
  CheckCircle,
  XCircle,
  AlertCircle,
  Paperclip,
  Smile,
  Mic,
  PhoneCall,
  Video,
  Info,
  Calendar,
  Tag,
  Users,
  BarChart3,
  TrendingUp,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  ThumbsUp,
  ThumbsDown,
  Meh,
  Frown,
  Smile as SmileIcon
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { toast } from "sonner"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

interface Conversation {
  id: string
  phoneNumber: string
  customerName?: string
  customerAvatar?: string
  botName: string
  botId: string
  status: "ACTIVE" | "CLOSED" | "ARCHIVED" | "PENDING"
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT"
  lastMessage: string
  messageCount: number
  unreadCount: number
  lastActivity: string
  startedAt: string
  assignedTo?: string
  tags?: string[]
  sentiment?: "POSITIVE" | "NEUTRAL" | "NEGATIVE"
  satisfaction?: number
  resolvedAt?: string
  category?: string
  source?: "WHATSAPP" | "WEBSITE" | "EMAIL" | "API"
}

interface Message {
  id: string
  content: string
  direction: "INCOMING" | "OUTGOING"
  timestamp: string
  sender: string
  senderAvatar?: string
  status?: "SENT" | "DELIVERED" | "READ" | "FAILED"
  attachments?: Array<{
    id: string
    name: string
    type: string
    url: string
    size: number
  }>
  reactions?: Array<{
    emoji: string
    count: number
  }>
  isEdited?: boolean
  editedAt?: string
}

interface ConversationAnalytics {
  totalConversations: number
  activeConversations: number
  avgResponseTime: number
  resolutionRate: number
  topBots: Array<{
    name: string
    conversations: number
  }>
  sentimentDistribution: {
    positive: number
    neutral: number
    negative: number
  }
}

export function ConversationsSection() {
  const [conversations, setConversations] = useState<Conversation[]>([
    {
      id: "1",
      phoneNumber: "+60123456789",
      customerName: "Ahmad Razif",
      customerAvatar: "/avatars/ahmad.jpg",
      botName: "Customer Service Bot",
      botId: "1",
      status: "ACTIVE",
      priority: "HIGH",
      lastMessage: "Saya ada masalah dengan produk yang saya beli semalam",
      messageCount: 12,
      unreadCount: 3,
      lastActivity: "2 minutes ago",
      startedAt: "2024-01-15T10:30:00Z",
      assignedTo: "Agent Sarah",
      tags: ["complaint", "urgent"],
      sentiment: "NEGATIVE",
      satisfaction: 2,
      category: "Product Issue",
      source: "WHATSAPP"
    },
    {
      id: "2",
      phoneNumber: "+60198765432",
      customerName: "Siti Aminah",
      customerAvatar: "/avatars/siti.jpg",
      botName: "Sales Assistant",
      botId: "2",
      status: "ACTIVE",
      priority: "MEDIUM",
      lastMessage: "Boleh saya tahu harga untuk produk ini?",
      messageCount: 8,
      unreadCount: 1,
      lastActivity: "15 minutes ago",
      startedAt: "2024-01-15T09:15:00Z",
      assignedTo: "Agent John",
      tags: ["inquiry"],
      sentiment: "NEUTRAL",
      category: "Sales Inquiry",
      source: "WEBSITE"
    },
    {
      id: "3",
      phoneNumber: "+60111222333",
      customerName: "Mohamed Hassan",
      customerAvatar: "/avatars/mohamed.jpg",
      botName: "Support Bot",
      botId: "3",
      status: "CLOSED",
      priority: "LOW",
      lastMessage: "Terima kasih atas bantuan anda",
      messageCount: 5,
      unreadCount: 0,
      lastActivity: "1 hour ago",
      startedAt: "2024-01-14T14:20:00Z",
      assignedTo: "Agent Lisa",
      tags: ["resolved"],
      sentiment: "POSITIVE",
      satisfaction: 5,
      resolvedAt: "2024-01-15T11:30:00Z",
      category: "Technical Support",
      source: "EMAIL"
    },
    {
      id: "4",
      phoneNumber: "+60144556677",
      customerName: "Fatimah Ismail",
      customerAvatar: "/avatars/fatimah.jpg",
      botName: "FAQ Bot",
      botId: "4",
      status: "ACTIVE",
      priority: "URGENT",
      lastMessage: "Saya perlu bantuan segera!",
      messageCount: 3,
      unreadCount: 2,
      lastActivity: "5 minutes ago",
      startedAt: "2024-01-15T11:45:00Z",
      assignedTo: "Agent Ahmad",
      tags: ["urgent", "escalated"],
      sentiment: "NEGATIVE",
      satisfaction: 1,
      category: "Emergency",
      source: "WHATSAPP"
    },
    {
      id: "5",
      phoneNumber: "+60155667788",
      customerName: "Rashid Rahman",
      customerAvatar: "/avatars/rashid.jpg",
      botName: "Order Tracking Bot",
      botId: "5",
      status: "PENDING",
      priority: "MEDIUM",
      lastMessage: "Di mana status pesanan saya?",
      messageCount: 2,
      unreadCount: 1,
      lastActivity: "30 minutes ago",
      startedAt: "2024-01-15T08:00:00Z",
      tags: ["order"],
      sentiment: "NEUTRAL",
      category: "Order Status",
      source: "API"
    }
  ])

  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      content: "Helo, saya ada masalah dengan produk yang saya beli semalam",
      direction: "INCOMING",
      timestamp: "2024-01-15T10:30:00Z",
      sender: "Ahmad Razif",
      senderAvatar: "/avatars/ahmad.jpg",
      status: "READ"
    },
    {
      id: "2",
      content: "Helo Ahmad, maaf atas masalah yang anda hadapi. Boleh anda terangkan dengan lebih terperinci?",
      direction: "OUTGOING",
      timestamp: "2024-01-15T10:31:00Z",
      sender: "Customer Service Bot",
      status: "READ"
    },
    {
      id: "3",
      content: "Produk yang saya beli tidak berfungsi seperti yang dijanjikan",
      direction: "INCOMING",
      timestamp: "2024-01-15T10:32:00Z",
      sender: "Ahmad Razif",
      senderAvatar: "/avatars/ahmad.jpg",
      status: "READ"
    }
  ])

  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null)
  const [newMessage, setNewMessage] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [priorityFilter, setPriorityFilter] = useState("all")
  const [isAnalyticsDialogOpen, setIsAnalyticsDialogOpen] = useState(false)
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false)
  const [analytics, setAnalytics] = useState<ConversationAnalytics | null>(null)
  const [isRecording, setIsRecording] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Simulate real-time updates
    const interval = setInterval(() => {
      setConversations(prev => prev.map(conv =>
        conv.id === "1"
          ? { ...conv, unreadCount: Math.min(conv.unreadCount + 1, 9) }
          : conv
      ))
    }, 10000)

    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  const sendMessage = () => {
    if (!newMessage.trim() || !selectedConversation) return

    const newMsg: Message = {
      id: Date.now().toString(),
      content: newMessage,
      direction: "OUTGOING",
      timestamp: new Date().toISOString(),
      sender: "Agent",
      status: "SENT"
    }

    setMessages([...messages, newMsg])
    setNewMessage("")
    scrollToBottom()
    toast.success("Message sent successfully")
  }

  const archiveConversation = (conversationId: string) => {
    setConversations(conversations.map(conv =>
      conv.id === conversationId
        ? { ...conv, status: "ARCHIVED" as const }
        : conv
    ))
    toast.success("Conversation archived")
  }

  const assignConversation = (conversationId: string, agent: string) => {
    setConversations(conversations.map(conv =>
      conv.id === conversationId
        ? { ...conv, assignedTo: agent }
        : conv
    ))
    toast.success(`Conversation assigned to ${agent}`)
  }

  const fetchAnalytics = async () => {
    // Simulate API call
    const analyticsData: ConversationAnalytics = {
      totalConversations: conversations.length,
      activeConversations: conversations.filter(c => c.status === "ACTIVE").length,
      avgResponseTime: 2.5,
      resolutionRate: 78.5,
      topBots: [
        { name: "Customer Service Bot", conversations: 45 },
        { name: "Sales Assistant", conversations: 32 },
        { name: "Support Bot", conversations: 28 }
      ],
      sentimentDistribution: {
        positive: 45,
        neutral: 35,
        negative: 20
      }
    }
    setAnalytics(analyticsData)
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "URGENT":
        return "bg-red-500"
      case "HIGH":
        return "bg-orange-500"
      case "MEDIUM":
        return "bg-yellow-500"
      case "LOW":
        return "bg-green-500"
      default:
        return "bg-gray-500"
    }
  }

  const getSentimentIcon = (sentiment?: string) => {
    switch (sentiment) {
      case "POSITIVE":
        return <ThumbsUp className="h-4 w-4 text-green-500" />
      case "NEGATIVE":
        return <ThumbsDown className="h-4 w-4 text-red-500" />
      case "NEUTRAL":
        return <Meh className="h-4 w-4 text-yellow-500" />
      default:
        return <SmileIcon className="h-4 w-4 text-gray-500" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return "text-green-600 bg-green-50"
      case "CLOSED":
        return "text-gray-600 bg-gray-50"
      case "ARCHIVED":
        return "text-blue-600 bg-blue-50"
      case "PENDING":
        return "text-yellow-600 bg-yellow-50"
      default:
        return "text-gray-600 bg-gray-50"
    }
  }

  const filteredConversations = conversations.filter(conv => {
    const matchesSearch = conv.customerName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conv.phoneNumber.includes(searchQuery) ||
      conv.lastMessage.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === "all" || conv.status === statusFilter
    const matchesPriority = priorityFilter === "all" || conv.priority === priorityFilter
    return matchesSearch && matchesStatus && matchesPriority
  })

  const handleRefreshAll = async () => {
    setIsRefreshing(true)
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000))
    setIsRefreshing(false)
    toast.success("Conversations refreshed successfully")
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Conversations</h1>
          <p className="text-muted-foreground">Manage customer conversations across all bots</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefreshAll}
            disabled={isRefreshing}
          >
            <RefreshCw className={cn("h-4 w-4 mr-2", isRefreshing && "animate-spin")} />
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              fetchAnalytics()
              setIsAnalyticsDialogOpen(true)
            }}
          >
            <BarChart3 className="h-4 w-4 mr-2" />
            Analytics
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Conversations</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{conversations.length}</div>
            <div className="flex items-center text-xs text-muted-foreground">
              <ArrowUpRight className="h-3 w-3 mr-1 text-green-500" />
              <span className="text-green-500">+12%</span> from yesterday
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {conversations.filter(c => c.status === "ACTIVE").length}
            </div>
            <p className="text-xs text-muted-foreground">
              Need attention
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Unread Messages</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {conversations.reduce((acc, conv) => acc + conv.unreadCount, 0)}
            </div>
            <p className="text-xs text-muted-foreground">
              Across all conversations
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Response Time</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">2.5m</div>
            <div className="flex items-center text-xs text-muted-foreground">
              <ArrowDownRight className="h-3 w-3 mr-1 text-green-500" />
              <span className="text-green-500">-15%</span> improvement
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search conversations..."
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
            <SelectItem value="ACTIVE">Active</SelectItem>
            <SelectItem value="CLOSED">Closed</SelectItem>
            <SelectItem value="ARCHIVED">Archived</SelectItem>
            <SelectItem value="PENDING">Pending</SelectItem>
          </SelectContent>
        </Select>
        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priority</SelectItem>
            <SelectItem value="URGENT">Urgent</SelectItem>
            <SelectItem value="HIGH">High</SelectItem>
            <SelectItem value="MEDIUM">Medium</SelectItem>
            <SelectItem value="LOW">Low</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Conversations List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Conversation List */}
        <div className="lg:col-span-1 space-y-2">
          <ScrollArea className="h-[600px]">
            {filteredConversations.map((conversation) => (
              <Card
                key={conversation.id}
                className={cn(
                  "cursor-pointer transition-colors hover:bg-accent",
                  selectedConversation?.id === conversation.id && "bg-accent"
                )}
                onClick={() => setSelectedConversation(conversation)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={conversation.customerAvatar} alt={conversation.customerName} />
                        <AvatarFallback>
                          {conversation.customerName?.charAt(0) || conversation.phoneNumber.slice(-2)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium truncate">{conversation.customerName || conversation.phoneNumber}</p>
                          {conversation.unreadCount > 0 && (
                            <Badge variant="destructive" className="text-xs">
                              {conversation.unreadCount}
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground truncate">{conversation.lastMessage}</p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <div className={cn("w-2 h-2 rounded-full", getPriorityColor(conversation.priority))} />
                      <span className="text-xs text-muted-foreground">{conversation.lastActivity}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        {conversation.botName}
                      </Badge>
                      {conversation.sentiment && (
                        <div className="flex items-center">
                          {getSentimentIcon(conversation.sentiment)}
                        </div>
                      )}
                    </div>
                    <Badge
                      variant="secondary"
                      className={cn("text-xs", getStatusColor(conversation.status))}
                    >
                      {conversation.status}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </ScrollArea>
        </div>

        {/* Conversation Detail */}
        <div className="lg:col-span-2">
          {selectedConversation ? (
            <Card className="h-[600px] flex flex-col">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={selectedConversation.customerAvatar} alt={selectedConversation.customerName} />
                      <AvatarFallback>
                        {selectedConversation.customerName?.charAt(0) || selectedConversation.phoneNumber.slice(-2)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="font-semibold">{selectedConversation.customerName || selectedConversation.phoneNumber}</h3>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span>Bot: {selectedConversation.botName}</span>
                        <span>•</span>
                        <span>Started: {new Date(selectedConversation.startedAt).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-xs">
                          {selectedConversation.category}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {selectedConversation.source}
                        </Badge>
                        {selectedConversation.assignedTo && (
                          <Badge variant="secondary" className="text-xs">
                            {selectedConversation.assignedTo}
                          </Badge>
                        )}
                      </div>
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
                      <DropdownMenuItem onClick={() => {
                        setSelectedConversation(selectedConversation)
                        setIsDetailsDialogOpen(true)
                      }}>
                        <Info className="h-4 w-4 mr-2" />
                        View Details
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => archiveConversation(selectedConversation.id)}>
                        <Archive className="h-4 w-4 mr-2" />
                        Archive
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem>
                        <PhoneCall className="h-4 w-4 mr-2" />
                        Call
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <Video className="h-4 w-4 mr-2" />
                        Video Call
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem>
                        <Download className="h-4 w-4 mr-2" />
                        Export
                      </DropdownMenuItem>
                      <DropdownMenuItem className="text-red-600">
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>

              {/* Messages */}
              <CardContent className="flex-1 overflow-hidden">
                <ScrollArea className="h-[400px] pr-4">
                  <div className="space-y-4">
                    {messages.map((message) => (
                      <div
                        key={message.id}
                        className={cn(
                          "flex gap-3",
                          message.direction === "OUTGOING" && "justify-end"
                        )}
                      >
                        {message.direction === "INCOMING" && (
                          <Avatar className="h-8 w-8 mt-1">
                            <AvatarImage src={message.senderAvatar} alt={message.sender} />
                            <AvatarFallback>
                              {message.sender.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                        )}
                        <div
                          className={cn(
                            "max-w-[70%] rounded-lg p-3",
                            message.direction === "OUTGOING"
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted"
                          )}
                        >
                          <p className="text-sm">{message.content}</p>
                          <div className="flex items-center justify-between mt-1">
                            <span className="text-xs opacity-70">
                              {new Date(message.timestamp).toLocaleTimeString()}
                            </span>
                            {message.direction === "OUTGOING" && message.status && (
                              <div className="flex items-center gap-1">
                                {message.status === "SENT" && <CheckCircle className="h-3 w-3" />}
                                {message.status === "DELIVERED" && <CheckCircle className="h-3 w-3" />}
                                {message.status === "READ" && <CheckCircle className="h-3 w-3 text-blue-500" />}
                                {message.status === "FAILED" && <XCircle className="h-3 w-3 text-red-500" />}
                              </div>
                            )}
                          </div>
                        </div>
                        {message.direction === "OUTGOING" && (
                          <Avatar className="h-8 w-8 mt-1">
                            <AvatarFallback>Bot</AvatarFallback>
                          </Avatar>
                        )}
                      </div>
                    ))}
                    <div ref={messagesEndRef} />
                  </div>
                </ScrollArea>
              </CardContent>

              {/* Message Input */}
              <div className="p-4 border-t">
                <div className="flex items-end gap-2">
                  <Button variant="ghost" size="sm">
                    <Paperclip className="h-4 w-4" />
                  </Button>
                  <div className="flex-1">
                    <Textarea
                      placeholder="Type a message..."
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault()
                          sendMessage()
                        }
                      }}
                      className="min-h-[40px] resize-none"
                    />
                  </div>
                  <Button variant="ghost" size="sm">
                    <Smile className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsRecording(!isRecording)}
                    className={cn(isRecording && "text-red-500")}
                  >
                    <Mic className="h-4 w-4" />
                  </Button>
                  <Button onClick={sendMessage} disabled={!newMessage.trim()}>
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ) : (
            <Card className="h-[600px] flex items-center justify-center">
              <div className="text-center">
                <MessageSquare className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No conversation selected</h3>
                <p className="text-muted-foreground">Select a conversation from the list to view details</p>
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Analytics Dialog */}
      <Dialog open={isAnalyticsDialogOpen} onOpenChange={setIsAnalyticsDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Conversation Analytics</DialogTitle>
            <DialogDescription>
              Performance metrics and insights
            </DialogDescription>
          </DialogHeader>
          {analytics && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Total Conversations</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{analytics.totalConversations}</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Active Conversations</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{analytics.activeConversations}</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Avg Response Time</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{analytics.avgResponseTime}m</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Resolution Rate</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{analytics.resolutionRate}%</div>
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-4">
                <div>
                  <h4 className="font-medium mb-2">Top Performing Bots</h4>
                  <div className="space-y-2">
                    {analytics.topBots.map((bot, index) => (
                      <div key={index} className="flex items-center justify-between p-2 border rounded">
                        <span className="font-medium">{bot.name}</span>
                        <Badge variant="secondary">{bot.conversations} conversations</Badge>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-2">Sentiment Distribution</h4>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Positive</span>
                      <div className="flex items-center gap-2">
                        <Progress value={analytics.sentimentDistribution.positive} className="w-20" />
                        <span className="text-sm">{analytics.sentimentDistribution.positive}%</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Neutral</span>
                      <div className="flex items-center gap-2">
                        <Progress value={analytics.sentimentDistribution.neutral} className="w-20" />
                        <span className="text-sm">{analytics.sentimentDistribution.neutral}%</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Negative</span>
                      <div className="flex items-center gap-2">
                        <Progress value={analytics.sentimentDistribution.negative} className="w-20" />
                        <span className="text-sm">{analytics.sentimentDistribution.negative}%</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Details Dialog */}
      <Dialog open={isDetailsDialogOpen} onOpenChange={setIsDetailsDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Conversation Details</DialogTitle>
            <DialogDescription>
              Full information about the conversation
            </DialogDescription>
          </DialogHeader>
          {selectedConversation && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm text-muted-foreground">Customer Name</Label>
                  <p className="font-medium">{selectedConversation.customerName || "N/A"}</p>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Phone Number</Label>
                  <p className="font-medium">{selectedConversation.phoneNumber}</p>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Bot</Label>
                  <p className="font-medium">{selectedConversation.botName}</p>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Status</Label>
                  <Badge
                    variant="secondary"
                    className={cn("text-xs", getStatusColor(selectedConversation.status))}
                  >
                    {selectedConversation.status}
                  </Badge>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Priority</Label>
                  <div className="flex items-center gap-2">
                    <div className={cn("w-2 h-2 rounded-full", getPriorityColor(selectedConversation.priority))} />
                    <span className="font-medium">{selectedConversation.priority}</span>
                  </div>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Assigned To</Label>
                  <p className="font-medium">{selectedConversation.assignedTo || "Unassigned"}</p>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Category</Label>
                  <p className="font-medium">{selectedConversation.category}</p>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Source</Label>
                  <p className="font-medium">{selectedConversation.source}</p>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Started At</Label>
                  <p className="font-medium">{new Date(selectedConversation.startedAt).toLocaleString()}</p>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Last Activity</Label>
                  <p className="font-medium">{selectedConversation.lastActivity}</p>
                </div>
              </div>

              <div>
                <Label className="text-sm text-muted-foreground">Tags</Label>
                <div className="flex flex-wrap gap-1 mt-1">
                  {selectedConversation.tags?.map((tag, index) => (
                    <Badge key={index} variant="secondary" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label className="text-sm text-muted-foreground">Messages</Label>
                  <p className="font-medium">{selectedConversation.messageCount}</p>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Unread</Label>
                  <p className="font-medium">{selectedConversation.unreadCount}</p>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Satisfaction</Label>
                  <div className="flex items-center">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={cn(
                          "h-4 w-4",
                          i < (selectedConversation.satisfaction || 0)
                            ? "text-yellow-400 fill-current"
                            : "text-gray-300"
                        )}
                      />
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