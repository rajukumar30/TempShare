import { z } from "zod";
import { MAX_MESSAGE_LENGTH } from "@/constants";

export const createMessageSchema = z.object({
  content: z.string().min(1).max(MAX_MESSAGE_LENGTH),
});
