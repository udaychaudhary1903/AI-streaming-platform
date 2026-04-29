import { Webhook } from "svix";
import { headers } from "next/headers";

import { db } from "@/src/db";
import { users } from "@/src/db/schema";

export async function POST(req: Request) {
  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;

  if (!WEBHOOK_SECRET) {
    throw new Error("Missing CLERK_WEBHOOK_SECRET");
  }

  const payload = await req.text();

  const headerPayload = await headers();

  const svixHeaders = {
    "svix-id": headerPayload.get("svix-id")!,
    "svix-timestamp": headerPayload.get("svix-timestamp")!,
    "svix-signature": headerPayload.get("svix-signature")!,
  };

  const wh = new Webhook(WEBHOOK_SECRET);

  let evt: any;

  try {
    evt = wh.verify(payload, svixHeaders);
  } catch (err) {
    console.error("Webhook verification failed", err);
    return new Response("Error occurred", {
      status: 400,
    });
  }

  const eventType = evt.type;

  // USER CREATED
  if (eventType === "user.created") {
    const { id, image_url, first_name, last_name } = evt.data;

    const name =
      `${first_name ?? ""} ${last_name ?? ""}`.trim() || "User";

    try {
      await db.insert(users).values({
        clerkId: id,
        name,
        imageUrl: image_url,
      });

      console.log("User inserted into database");
    } catch (error) {
      console.error("DB Insert Error:", error);
    }
  }

  return new Response("", { status: 200 });
}