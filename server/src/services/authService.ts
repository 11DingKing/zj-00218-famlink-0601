import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { config } from "../config";
import { get, run } from "../db";
import { User, AuthPayload } from "../types";

export async function login(
  username: string,
  password: string,
): Promise<{ token: string; user: AuthPayload } | null> {
  const user = await get<User>("SELECT * FROM users WHERE username = ?", [
    username,
  ]);
  if (!user) return null;

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) return null;

  const payload: AuthPayload = {
    userId: user.id,
    role: user.role,
    name: user.name,
  };

  const token = jwt.sign(payload, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn as any,
  });
  return { token, user: payload };
}

export async function createUser(
  username: string,
  password: string,
  role: "parent" | "teacher" | "dispatcher",
  name: string,
  phone: string,
): Promise<number> {
  const hashedPassword = await bcrypt.hash(password, 10);
  return run(
    "INSERT INTO users (username, password, role, name, phone) VALUES (?, ?, ?, ?, ?)",
    [username, hashedPassword, role, name, phone],
  );
}

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function getUserById(userId: number): Promise<User | undefined> {
  return get<User>("SELECT * FROM users WHERE id = ?", [userId]);
}
