import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function GET() {
  try {
    const aiServices = await db.aIService.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    })

    return NextResponse.json(aiServices)
  } catch (error) {
    console.error("Error fetching AI services:", error)
    return NextResponse.json(
      { error: "Failed to fetch AI services" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, type, config, apiKey, baseUrl, model, maxTokens, temperature } = body

    if (!name || !type || !config) {
      return NextResponse.json(
        { error: "Name, type, and config are required" },
        { status: 400 }
      )
    }

    // Validate service type
    const validTypes = ["openai", "anthropic", "google", "glm", "custom"]
    if (!validTypes.includes(type)) {
      return NextResponse.json(
        { error: `Invalid service type. Must be one of: ${validTypes.join(", ")}` },
        { status: 400 }
      )
    }

    // Validate GLM-specific requirements
    if (type === "glm") {
      if (!apiKey) {
        return NextResponse.json(
          { error: "API key is required for GLM service" },
          { status: 400 }
        )
      }
      if (!model || !model.startsWith("glm-")) {
        return NextResponse.json(
          { error: "Valid GLM model is required (e.g., glm-4.5)" },
          { status: 400 }
        )
      }
    }

    const aiService = await db.aIService.create({
      data: {
        name,
        type,
        model: model || getDefaultModel(type),
        config: JSON.stringify(config),
        apiKey,
        baseUrl,
        maxTokens: maxTokens || 1000,
        temperature: temperature || 0.7,
        isActive: true,
        userId: "default-user" // In real app, get from auth
      }
    })

    return NextResponse.json(aiService, { status: 201 })
  } catch (error) {
    console.error("Error creating AI service:", error)
    return NextResponse.json(
      { error: "Failed to create AI service" },
      { status: 500 }
    )
  }
}

function getDefaultModel(type: string): string {
  switch (type) {
    case "openai":
      return "gpt-4"
    case "anthropic":
      return "claude-3-sonnet"
    case "google":
      return "gemini-pro"
    case "glm":
      return "glm-4.5"
    default:
      return "custom-model"
  }
}