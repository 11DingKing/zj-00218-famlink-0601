import { Server as HTTPServer } from "http";
import { Server, Socket } from "socket.io";
import { getAllBuses, updateBusLocation } from "../services/dispatcherService";
import { getBusLocation } from "../services/parentService";
import { config } from "../config";

let io: Server | null = null;

const busBaseLocations: Record<number, { lat: number; lng: number }> = {};

export function initSocket(server: HTTPServer): void {
  io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
    path: "/socket.io",
  });

  io.on("connection", (socket: Socket) => {
    console.log("客户端连接:", socket.id);

    socket.on("subscribe:bus", (busId: number) => {
      socket.join(`bus:${busId}`);
      console.log(`客户端 ${socket.id} 订阅车辆 ${busId}`);
    });

    socket.on("unsubscribe:bus", (busId: number) => {
      socket.leave(`bus:${busId}`);
      console.log(`客户端 ${socket.id} 取消订阅车辆 ${busId}`);
    });

    socket.on("subscribe:parent", (parentId: number) => {
      socket.join(`parent:${parentId}`);
      console.log(`客户端 ${socket.id} 订阅家长 ${parentId}`);
    });

    socket.on("subscribe:teacher", (teacherId: number) => {
      socket.join(`teacher:${teacherId}`);
      console.log(`客户端 ${socket.id} 订阅老师 ${teacherId}`);
    });

    socket.on("subscribe:dispatcher", (dispatcherId: number) => {
      socket.join(`dispatcher:${dispatcherId}`);
      socket.join("dispatchers");
      console.log(`客户端 ${socket.id} 订阅调度 ${dispatcherId}`);
    });

    socket.on("disconnect", () => {
      console.log("客户端断开连接:", socket.id);
    });
  });

  initBusLocationSimulation();
  console.log("Socket.io 服务已启动");
}

export function emitNotification(notification: any): void {
  if (!io) return;
  io.emit("notification", notification);
}

export function emitBusLocation(busId: number, location: any): void {
  if (!io) return;
  io.to(`bus:${busId}`).emit("bus:location", { busId, location });
}

export function emitArrivalReceipt(receipt: any): void {
  if (!io) return;
  io.emit("arrival:receipt", receipt);
}

export function emitEmergencyContactToTeacher(contact: any): void {
  if (!io) return;
  if (contact.teacher_id) {
    io.to(`teacher:${contact.teacher_id}`).emit("emergency:contact", contact);
  }
}

export function emitEmergencyContactToDispatcher(contact: any): void {
  if (!io) return;
  io.to("dispatchers").emit("emergency:contact", contact);
}

export function emitEmergencyContactUpdate(contact: any): void {
  if (!io) return;
  if (contact.parent_id) {
    io.to(`parent:${contact.parent_id}`).emit("emergency:update", contact);
  }
  if (contact.teacher_id) {
    io.to(`teacher:${contact.teacher_id}`).emit("emergency:update", contact);
  }
  io.to("dispatchers").emit("emergency:update", contact);
}

async function initBusLocationSimulation(): Promise<void> {
  try {
    const buses = await getAllBuses();
    buses.forEach((bus, index) => {
      busBaseLocations[bus.id] = {
        lat: 30.2741 + index * 0.01,
        lng: 120.1551 + index * 0.01,
      };
    });

    setInterval(async () => {
      for (const bus of buses) {
        const baseLoc = busBaseLocations[bus.id];
        if (baseLoc) {
          const lat = baseLoc.lat + (Math.random() - 0.5) * 0.002;
          const lng = baseLoc.lng + (Math.random() - 0.5) * 0.002;

          try {
            await updateBusLocation(bus.id, lat, lng);
            const location = await getBusLocation(bus.id);
            if (location) {
              emitBusLocation(bus.id, location);
            }
          } catch (err) {
            console.error("更新车辆位置失败:", err);
          }
        }
      }
    }, config.busLocationUpdateInterval);

    console.log("车辆位置模拟已启动");
  } catch (err) {
    console.error("初始化车辆位置模拟失败:", err);
  }
}
