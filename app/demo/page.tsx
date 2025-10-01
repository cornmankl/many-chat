"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { MessageCircle, Send, Bot, Phone, Zap, CheckCircle, XCircle, Loader2 } from 'lucide-react';

export default function DemoPage() {
    const [messages, setMessages] = useState<Array<{
        id: string;
        text: string;
        sender: 'user' | 'bot';
        timestamp: Date;
        status?: 'sending' | 'sent' | 'delivered' | 'failed';
    }>>([]);

    const [newMessage, setNewMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [phoneNumber, setPhoneNumber] = useState('+60123456789');
    const [subscriberId, setSubscriberId] = useState('demo_user_123');

    const sendMessage = async (type: 'whatsapp' | 'manychat' | 'ai') => {
        if (!newMessage.trim()) return;

        const messageId = Date.now().toString();
        const userMessage = {
            id: messageId,
            text: newMessage,
            sender: 'user' as const,
            timestamp: new Date(),
            status: 'sending' as const
        };

        setMessages(prev => [...prev, userMessage]);
        setIsLoading(true);
        setNewMessage('');

        try {
            let response;

            if (type === 'whatsapp') {
                response = await fetch('/api/whatsapp/send', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        to: phoneNumber,
                        message: newMessage,
                        useManyChat: false
                    })
                });
            } else if (type === 'manychat') {
                response = await fetch('/api/manychat/send', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        subscriberId: subscriberId,
                        message: newMessage
                    })
                });
            } else if (type === 'ai') {
                response = await fetch('/api/ai/glm', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        prompt: newMessage
                    })
                });
            }

            const result = await response?.json();

            // Update user message status
            setMessages(prev => prev.map(msg =>
                msg.id === messageId
                    ? { ...msg, status: response?.ok ? 'sent' : 'failed' }
                    : msg
            ));

            // Add bot response
            if (response?.ok && result) {
                const botMessage = {
                    id: (Date.now() + 1).toString(),
                    text: result.response || result.message || 'Message sent successfully!',
                    sender: 'bot' as const,
                    timestamp: new Date(),
                    status: 'delivered' as const
                };
                setMessages(prev => [...prev, botMessage]);
            }
        } catch (error) {
            console.error('Error sending message:', error);
            setMessages(prev => prev.map(msg =>
                msg.id === messageId
                    ? { ...msg, status: 'failed' }
                    : msg
            ));
        } finally {
            setIsLoading(false);
        }
    };

    const getStatusIcon = (status?: string) => {
        switch (status) {
            case 'sending': return <Loader2 className="w-3 h-3 animate-spin text-blue-500" />;
            case 'sent': return <CheckCircle className="w-3 h-3 text-green-500" />;
            case 'delivered': return <CheckCircle className="w-3 h-3 text-green-600" />;
            case 'failed': return <XCircle className="w-3 h-3 text-red-500" />;
            default: return null;
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-bold text-gray-900 mb-2">
                        🤖 WhatsApp Bot Demo
                    </h1>
                    <p className="text-lg text-gray-600">
                        Test your WhatsApp bot with ManyChat & GLM-4.6 AI integration
                    </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Chat Interface */}
                    <div className="lg:col-span-2">
                        <Card className="h-[600px] flex flex-col">
                            <CardHeader className="pb-3">
                                <CardTitle className="flex items-center gap-2">
                                    <MessageCircle className="w-5 h-5" />
                                    Live Chat Demo
                                </CardTitle>
                                <CardDescription>
                                    Send messages and see responses in real-time
                                </CardDescription>
                            </CardHeader>

                            <CardContent className="flex-1 flex flex-col">
                                {/* Messages */}
                                <div className="flex-1 overflow-y-auto space-y-4 mb-4 p-4 bg-gray-50 rounded-lg">
                                    {messages.length === 0 ? (
                                        <div className="text-center text-gray-500 py-8">
                                            <Bot className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                                            <p>Start a conversation by typing a message below</p>
                                        </div>
                                    ) : (
                                        messages.map((message) => (
                                            <div
                                                key={message.id}
                                                className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                                            >
                                                <div
                                                    className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${message.sender === 'user'
                                                            ? 'bg-blue-500 text-white'
                                                            : 'bg-white text-gray-900 border'
                                                        }`}
                                                >
                                                    <p className="text-sm">{message.text}</p>
                                                    <div className="flex items-center justify-between mt-1">
                                                        <span className="text-xs opacity-70">
                                                            {message.timestamp.toLocaleTimeString()}
                                                        </span>
                                                        {message.sender === 'user' && (
                                                            <span className="ml-2">
                                                                {getStatusIcon(message.status)}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                    {isLoading && (
                                        <div className="flex justify-start">
                                            <div className="bg-white text-gray-900 border px-4 py-2 rounded-lg">
                                                <div className="flex items-center gap-2">
                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                    <span className="text-sm">Bot is typing...</span>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Message Input */}
                                <div className="flex gap-2">
                                    <Textarea
                                        value={newMessage}
                                        onChange={(e) => setNewMessage(e.target.value)}
                                        placeholder="Type your message here..."
                                        className="flex-1 min-h-[60px] resize-none"
                                        onKeyPress={(e) => {
                                            if (e.key === 'Enter' && !e.shiftKey) {
                                                e.preventDefault();
                                                sendMessage('ai');
                                            }
                                        }}
                                    />
                                    <Button
                                        onClick={() => sendMessage('ai')}
                                        disabled={!newMessage.trim() || isLoading}
                                        className="px-6"
                                    >
                                        <Send className="w-4 h-4" />
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Control Panel */}
                    <div className="space-y-6">
                        {/* Quick Actions */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Zap className="w-5 h-5" />
                                    Quick Actions
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <Button
                                    onClick={() => sendMessage('whatsapp')}
                                    disabled={isLoading}
                                    className="w-full justify-start"
                                    variant="outline"
                                >
                                    <Phone className="w-4 h-4 mr-2" />
                                    Send via WhatsApp
                                </Button>

                                <Button
                                    onClick={() => sendMessage('manychat')}
                                    disabled={isLoading}
                                    className="w-full justify-start"
                                    variant="outline"
                                >
                                    <MessageCircle className="w-4 h-4 mr-2" />
                                    Send via ManyChat
                                </Button>

                                <Button
                                    onClick={() => sendMessage('ai')}
                                    disabled={isLoading}
                                    className="w-full justify-start"
                                    variant="outline"
                                >
                                    <Bot className="w-4 h-4 mr-2" />
                                    Ask GLM-4.6 AI
                                </Button>
                            </CardContent>
                        </Card>

                        {/* Settings */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Settings</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div>
                                    <label className="text-sm font-medium mb-2 block">
                                        Phone Number
                                    </label>
                                    <Input
                                        value={phoneNumber}
                                        onChange={(e) => setPhoneNumber(e.target.value)}
                                        placeholder="+60123456789"
                                    />
                                </div>

                                <div>
                                    <label className="text-sm font-medium mb-2 block">
                                        Subscriber ID
                                    </label>
                                    <Input
                                        value={subscriberId}
                                        onChange={(e) => setSubscriberId(e.target.value)}
                                        placeholder="demo_user_123"
                                    />
                                </div>
                            </CardContent>
                        </Card>

                        {/* Status */}
                        <Card>
                            <CardHeader>
                                <CardTitle>System Status</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm">WhatsApp Bot</span>
                                    <Badge variant="outline" className="text-green-600 border-green-600">
                                        <CheckCircle className="w-3 h-3 mr-1" />
                                        Online
                                    </Badge>
                                </div>

                                <div className="flex items-center justify-between">
                                    <span className="text-sm">ManyChat API</span>
                                    <Badge variant="outline" className="text-green-600 border-green-600">
                                        <CheckCircle className="w-3 h-3 mr-1" />
                                        Connected
                                    </Badge>
                                </div>

                                <div className="flex items-center justify-between">
                                    <span className="text-sm">GLM-4.6 AI</span>
                                    <Badge variant="outline" className="text-green-600 border-green-600">
                                        <CheckCircle className="w-3 h-3 mr-1" />
                                        Ready
                                    </Badge>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>

                {/* Instructions */}
                <Card className="mt-6">
                    <CardHeader>
                        <CardTitle>How to Use</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                            <div>
                                <h4 className="font-semibold mb-2">1. Type Message</h4>
                                <p>Type your message in the chat box and press Enter or click Send</p>
                            </div>
                            <div>
                                <h4 className="font-semibold mb-2">2. Choose Method</h4>
                                <p>Use Quick Actions to send via WhatsApp, ManyChat, or ask AI directly</p>
                            </div>
                            <div>
                                <h4 className="font-semibold mb-2">3. See Results</h4>
                                <p>Watch real-time responses and message status indicators</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
