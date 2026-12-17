import { NextRequest, NextResponse } from "next/server";

const DEFAULT_API_URL =
  "http://government-facility-api-dev-alb-1329386503.us-west-1.elb.amazonaws.com";

export async function forwardOwnerRequest(
  request: NextRequest,
  upstreamPath: string,
) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return NextResponse.json({ message: "Sign in to continue." }, { status: 401 });
  }

  const apiUrl = process.env.FACILITIES_API_URL ?? DEFAULT_API_URL;
  const headers = new Headers({ Authorization: authorization });
  const contentType = request.headers.get("content-type");
  if (contentType) {
    headers.set("Content-Type", contentType);
  }

  try {
    const response = await fetch(new URL(upstreamPath, apiUrl), {
      method: request.method,
      headers,
      body: ["GET", "HEAD"].includes(request.method)
        ? undefined
        : await request.text(),
      cache: "no-store",
    });

    return new NextResponse(await response.text(), {
      status: response.status,
      headers: {
        "Content-Type":
          response.headers.get("content-type") ?? "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { message: "The facility service is temporarily unavailable." },
      { status: 502 },
    );
  }
}
