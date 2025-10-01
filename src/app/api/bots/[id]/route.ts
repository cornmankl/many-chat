import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const bot = await db.bot.findUnique({
      where: { id: params.id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        conversations: {
          include: {
            messages: {
              orderBy: { timestamp: "desc" },
              take: 10
            }
          },
          orderBy: { updatedAt: "desc" }
        },
        webhooks: {
          orderBy: { createdAt: "desc" },
          take: 10
        }
      }
    })

    if (!bot) {
      return NextResponse.json(
        { error: "Bot not found" },
        { status: 404 }
      )
    }

    return NextResponse.json(bot)
  } catch (error) {
    console.error("Error fetching bot:", error)
    return NextResponse.json(
      { error: "Failed to fetch bot" },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const { name, phoneNumber, aiServiceId, webhookUrl, status } = body

    const bot = await db.bot.update({
      where: { id: params.id },
      data: {
        ...(name && { name }),
        ...(phoneNumber !== undefined && { phoneNumber }),
        ...(webhookUrl !== undefined && { webhookUrl }),
        ...(status && { status })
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

    return NextResponse.json(bot)
  } catch (error) {
    console.error("Error updating bot:", error)
    return NextResponse.json(
      { error: "Failed to update bot" },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await db.bot.delete({
      where: { id: params.id }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting bot:", error)
    return NextResponse.json(
      { error: "Failed to delete bot" },
      { status: 500 }
    )
  }
}