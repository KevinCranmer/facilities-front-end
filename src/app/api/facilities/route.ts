import { NextRequest, NextResponse } from "next/server";

const DEFAULT_API_URL =
  "http://government-facility-api-dev-alb-1329386503.us-west-1.elb.amazonaws.com";

const ALLOWED_PARAMETERS = [
  "search",
  "city",
  "state",
  "minimumCapacity",
  "page",
  "size",
  "sort",
  "direction",
] as const;

export async function GET(request: NextRequest) {
  const apiUrl = process.env.FACILITIES_API_URL ?? DEFAULT_API_URL;
  const upstreamUrl = new URL("/api/v1/facilities", apiUrl);

  for (const parameter of ALLOWED_PARAMETERS) {
    const value = request.nextUrl.searchParams.get(parameter);
    if (value) {
      upstreamUrl.searchParams.set(parameter, value);
    }
  }

  try {
    const response = await fetch(upstreamUrl, {
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    });

    const body = await response.text();
    const contentType =
      response.headers.get("content-type") ?? "application/json";

    return new NextResponse(body, {
      status: response.status,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      {
        error: "The facility service is temporarily unavailable.",
      },
      { status: 502 },
    );
  }
}
