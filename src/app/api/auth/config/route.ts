import { NextResponse } from "next/server";

export function GET() {
  const userPoolId = process.env.COGNITO_USER_POOL_ID;
  const userPoolClientId = process.env.COGNITO_CLIENT_ID;
  if (!userPoolId || !userPoolClientId) {
    return NextResponse.json(
      { message: "Owner sign-in is not configured for this environment." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    { userPoolId, userPoolClientId },
    { headers: { "Cache-Control": "no-store" } },
  );
}
