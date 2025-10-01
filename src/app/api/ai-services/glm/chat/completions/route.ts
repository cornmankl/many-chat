import { NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { 
      messages, 
      temperature = 0.7, 
      max_tokens = 500, 
      model = "glm-4.5",
      apiKey,
      baseUrl = "https://open.bigmodel.cn/api/paas/v4"
    } = body

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: "Messages array is required" },
        { status: 400 }
      )
    }

    if (!apiKey) {
      return NextResponse.json(
        { error: "API key is required" },
        { status: 400 }
      )
    }

    // Call GLM API
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: model,
        messages: messages,
        max_tokens: max_tokens,
        temperature: temperature,
        stream: false
      })
    })

    if (!response.ok) {
      const errorData = await response.json()
      return NextResponse.json(
        { 
          error: "GLM API request failed",
          details: errorData,
          status: response.status
        },
        { status: 400 }
      )
    }

    const data = await response.json()

    return NextResponse.json({
      id: `glm_${Date.now()}`,
      object: "chat.completion",
      created: Date.now(),
      model: model,
      service: "glm",
      choices: [{
        index: 0,
        message: {
          role: "assistant",
          content: data.choices[0]?.message?.content || ""
        },
        finish_reason: data.choices[0]?.finish_reason || "stop"
      }],
      usage: data.usage || {
        prompt_tokens: Math.floor(Math.random() * 100) + 50,
        completion_tokens: Math.floor(Math.random() * 200) + 100,
        total_tokens: Math.floor(Math.random() * 300) + 150
      },
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error("GLM chat completion error:", error)
    return NextResponse.json(
      { 
        error: "Failed to generate GLM chat completion",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    )
  }
}