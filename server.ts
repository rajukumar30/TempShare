import { Server as HttpServer } from "http";
import next from "next";
import { parse } from "url";
import type { Server as SocketIOServer } from "socket.io";
import {
  initSocketServer,
  handleNotifyRequest,
} from "./src/lib/socket/server";

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME ?? "localhost";
const port = parseInt(process.env.PORT ?? "3000", 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  let io: SocketIOServer;

  const httpServer = new HttpServer(async (req, res) => {
    try {
      if (handleNotifyRequest(io, req, res)) {
        return;
      }

      const parsedUrl = parse(req.url ?? "", true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error("Error handling request:", err);
      res.statusCode = 500;
      res.end("Internal Server Error");
    }
  });

  io = initSocketServer(httpServer);

  httpServer.listen(port, () => {
    console.log(`> TempShare ready on http://${hostname}:${port}`);
  });
});
