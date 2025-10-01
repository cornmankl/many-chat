import { NextRequest, NextResponse } from 'next/server'
import jwt from 'jsonwebtoken'

// Secret key for JWT (in production, this should be stored in environment variables)
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key'

// Interface for user payload
interface UserPayload {
  id: string
  email: string
  name: string
}

/**
 * Extract JWT token from request
 */
function extractToken(request: NextRequest): string | null {
  // Try to get token from Authorization header
  const authHeader = request.headers.get('authorization')
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7)
  }

  // Try to get token from cookies
  const token = request.cookies.get('token')?.value
  if (token) {
    return token
  }

  return null
}

/**
 * Verify JWT token and return user payload
 */
function verifyToken(token: string): UserPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as UserPayload
    return decoded
  } catch (error) {
    console.error('JWT verification error:', error)
    return null
  }
}

/**
 * Authentication middleware
 */
export async function withAuth(
  request: NextRequest,
  handler: (userId: string) => Promise<NextResponse>
): Promise<NextResponse> {
  // Extract token from request
  const token = extractToken(request)
  
  if (!token) {
    return NextResponse.json(
      { error: 'Authentication required' },
      { status: 401 }
    )
  }

  // Verify token
  const user = verifyToken(token)
  
  if (!user) {
    return NextResponse.json(
      { error: 'Invalid or expired token' },
      { status: 401 }
    )
  }

  // Call the handler with user ID
  return handler(user.id)
}

/**
 * Optional authentication middleware (doesn't fail if no token)
 */
export async function withOptionalAuth(
  request: NextRequest,
  handler: (userId?: string) => Promise<NextResponse>
): Promise<NextResponse> {
  // Extract token from request
  const token = extractToken(request)
  
  if (!token) {
    // Call handler without user ID
    return handler()
  }

  // Verify token
  const user = verifyToken(token)
  
  if (!user) {
    // Call handler without user ID
    return handler()
  }

  // Call handler with user ID
  return handler(user.id)
}

/**
 * Role-based authorization middleware
 */
export function withRole(allowedRoles: string[]) {
  return async function(
    request: NextRequest,
    handler: (userId: string, userRole: string) => Promise<NextResponse>
  ): Promise<NextResponse> {
    // Extract token from request
    const token = extractToken(request)
    
    if (!token) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Verify token
    const user = verifyToken(token)
    
    if (!user) {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      )
    }

    // Get user role (in a real app, this would come from a database)
    // For now, we'll assume the role is included in the JWT payload
    const userRole = (user as any).role || 'user'
    
    // Check if user has required role
    if (!allowedRoles.includes(userRole)) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      )
    }

    // Call handler with user ID and role
    return handler(user.id, userRole)
  }
}

/**
 * Generate JWT token for user
 */
export function generateToken(user: UserPayload): string {
  return jwt.sign(user, JWT_SECRET, { expiresIn: '7d' })
}

/**
 * Create a response with authentication cookie
 */
export function createAuthResponse(response: NextResponse, token: string): NextResponse {
  response.cookies.set('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60, // 7 days
    path: '/',
  })
  
  return response
}
