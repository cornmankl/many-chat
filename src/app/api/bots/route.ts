import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function GET() {
  try {
    const bots = await db.bot.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        conversations: {
          select: {
            id: true,
            participant: true,
            isActive: true,
            updatedAt: true
          }
        },
        _count: {
          select: {
            conversations: true,
            webhooks: true
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    })

    return NextResponse.json(bots)
  } catch (error) {
    console.error("Error fetching bots:", error)
    return NextResponse.json(
      { error: "Failed to fetch bots" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, phoneNumber, aiServiceId, webhookUrl } = body

    if (!name) {
      return NextResponse.json(
        { error: "Bot name is required" },
        { status: 400 }
      )
    }

    const bot = await db.bot.create({
      data: {
        name,
        phoneNumber: phoneNumber || "+1234567890", // Make required
        webhookUrl,
        userId: "default-user", // In a real app, get from auth
        status: "CREATED"
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    })

    return NextResponse.json(bot, { status: 201 })
  } catch (error) {
    console.error("Error creating bot:", error)
    return NextResponse.json(
      { error: "Failed to create bot" },
      { status: 500 }
    )
  }
}