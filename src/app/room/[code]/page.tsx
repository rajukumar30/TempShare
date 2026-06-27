import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { roomCodeSchema } from "@/lib/validators/room";
import { SITE_NAME } from "@/lib/site";
import { purgeExpiredContent } from "@/services/cleanup.service";
import { getRoomByCode } from "@/services/room.service";
import { RoomClient } from "@/components/room/room-client";

interface RoomPageProps {
  params: Promise<{ code: string }>;
}

export async function generateMetadata({
  params,
}: RoomPageProps): Promise<Metadata> {
  const { code } = await params;
  const parsed = roomCodeSchema.safeParse(code);

  if (!parsed.success) {
    return { title: "Room Not Found" };
  }

  return {
    title: `Room ${parsed.data}`,
    description: `Share files and text in room ${parsed.data} on ${SITE_NAME}.`,
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function RoomPage({ params }: RoomPageProps) {
  const { code } = await params;
  const parsed = roomCodeSchema.safeParse(code);

  if (!parsed.success) {
    notFound();
  }

  await purgeExpiredContent();

  const room = await getRoomByCode(parsed.data);

  if (!room) {
    notFound();
  }

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <RoomClient roomCode={room.room_code} />
    </main>
  );
}
