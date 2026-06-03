import type { NotificationType } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";

type Payload = {
  type: NotificationType;
  title: string;
  message: string;
  link?: string | null;
};

export async function notifyAllUsers(payload: Payload): Promise<void> {
  const users = await prisma.user.findMany({
    where: { role: "USER" },
    select: { id: true },
  });
  if (users.length === 0) return;
  await prisma.notification.createMany({
    data: users.map((u) => ({
      userId: u.id,
      type: payload.type,
      title: payload.title,
      message: payload.message,
      link: payload.link ?? null,
    })),
  });
}

export async function notifyUser(userId: string, payload: Payload): Promise<void> {
  await prisma.notification.create({
    data: {
      userId,
      type: payload.type,
      title: payload.title,
      message: payload.message,
      link: payload.link ?? null,
    },
  });
}
