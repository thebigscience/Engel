import type { Metadata } from "next";
import { MyRobot } from "@/features/kids/MyRobot";

export const metadata: Metadata = { title: "Mi robot" };

export default function MyRobotPage() {
  return <MyRobot />;
}
