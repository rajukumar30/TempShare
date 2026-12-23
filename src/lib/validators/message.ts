import { z } from "zod";
import { MAX_ENCRYPTED_MESSAGE_LENGTH } from "@/constants";

export const createMessageSchema = z.object({
  content: z.string().min(1).max(MAX_ENCRYPTED_MESSAGE_LENGTH),
});
