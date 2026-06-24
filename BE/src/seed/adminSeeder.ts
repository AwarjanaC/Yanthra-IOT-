import bcrypt from "bcrypt";
import { UserRole } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";
import { env } from "../config/env.js";

export const ensureAdminUser = async () => {
  const email = env.adminEmail.trim().toLowerCase();
  const password = env.adminPassword;

  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (!existingUser) {
    const passwordHash = await bcrypt.hash(password, 12);
    await prisma.user.create({
      data: {
        email,
        name: "Admin",
        passwordHash,
        role: UserRole.ADMIN,
      },
    });
    console.log(`Seeded admin user: ${email}`);
    return;
  }

  const updates: { role?: UserRole; passwordHash?: string } = {};

  if (existingUser.role !== UserRole.ADMIN) {
    updates.role = UserRole.ADMIN;
  }

  const passwordMatches = await bcrypt.compare(password, existingUser.passwordHash);
  if (!passwordMatches) {
    updates.passwordHash = await bcrypt.hash(password, 12);
  }

  if (Object.keys(updates).length > 0) {
    await prisma.user.update({
      where: { id: existingUser.id },
      data: updates,
    });
    console.log(`Updated admin user seed: ${email}`);
  }
};
