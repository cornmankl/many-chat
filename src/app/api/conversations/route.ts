import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const botId = searchParams.get("botId")
    const status = searchParams.get("status")
    const limit = Number(searchParams.get("limit")) || 50

    const where: any = {}
    if (botId) where.botId = botId
    if (status) where.isActive = status === "ACTIVE"

    const conversations = await db.conversation.findMany({
      where,
      include: {
        bot: {
          select: {
            id: true,
            name: true,
            phoneNumber: true
          }
        },
        messages: {
          orderBy: { timestamp: "desc" },
          take: 1
        },
        _count: {
          select: {
            messages: true
          }
        }
      },
      orderBy: { updatedAt: "desc" },
      take: limit
    })

    return NextResponse.json(conversations)
  } catch (error) {
    console.error("Error fetching conversations:", error)
    return NextResponse.json(
      { error: "Failed to fetch conversations" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { participant, botId } = body

    if (!participant || !botId) {
      return NextResponse.json(
        { error: "Participant and bot ID are required" },
        { status: 400 }
      )
    }

    // Check if conversation already exists
    const existingConversation = await db.conversation.findFirst({
      where: {
        participant,
        botId
      }
    })

    if (existingConversation) {
      return NextResponse.json(existingConversation)
    }

    const conversation = await db.conversation.create({
      data: {
        participant,
        botId,
        isActive: true
      },
      include: {
        bot: {
          select: {
            id: true,
            name: true,
            phoneNumber: true
          }
        }
      }
    })

    return NextResponse.json(conversation, { status: 201 })
  } catch (error) {
    console.error("Error creating conversation:", error)
    return NextResponse.json(
      { error: "Failed to create conversation" },
      { status: 500 }
    )
  }
}