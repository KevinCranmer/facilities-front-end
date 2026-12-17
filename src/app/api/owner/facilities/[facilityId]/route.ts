import { NextRequest } from "next/server";
import { forwardOwnerRequest } from "@/lib/owner-api";

type RouteContext = {
  params: Promise<{ facilityId: string }>;
};

async function facilityPath(context: RouteContext) {
  const { facilityId } = await context.params;
  return `/api/v1/owner/facilities/${encodeURIComponent(facilityId)}`;
}

export async function GET(request: NextRequest, context: RouteContext) {
  return forwardOwnerRequest(request, await facilityPath(context));
}

export async function PUT(request: NextRequest, context: RouteContext) {
  return forwardOwnerRequest(request, await facilityPath(context));
}
