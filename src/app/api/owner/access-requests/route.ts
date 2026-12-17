import { NextRequest } from "next/server";
import { forwardOwnerRequest } from "@/lib/owner-api";

export function GET(request: NextRequest) {
  return forwardOwnerRequest(request, "/api/v1/owner/access-requests");
}

export function POST(request: NextRequest) {
  return forwardOwnerRequest(request, "/api/v1/owner/access-requests");
}
