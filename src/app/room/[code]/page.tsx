import { notFound } from "next/navigation";
import { roomCodeSchema } from "@/lib/validators/room";
import { getRoomByCode } from "@/services/room.service";
import { RoomClient } from "@/components/room/room-client";

interface RoomPageProps {
  params: Promise<{ code: string }>;
}

export default async function RoomPage({ params }: RoomPageProps) {
  const { code } = await params;
  const parsed = roomCodeSchema.safeParse(code);

  if (!parsed.success) {
    notFound();
  }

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
