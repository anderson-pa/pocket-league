import { appManifest } from "@/lib/manifest";

export function GET() {
  return Response.json(appManifest("Pocket League", "/"));
}
