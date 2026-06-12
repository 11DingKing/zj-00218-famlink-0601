import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { io, Socket } from "socket.io-client";
import {
  BusLocation,
  Notification,
  ArrivalReceipt,
  EmergencyContact,
} from "../types";

interface SocketContextType {
  socket: Socket | null;
  busLocations: Record<number, BusLocation>;
  notifications: Notification[];
  arrivalReceipts: ArrivalReceipt[];
  emergencyContacts: EmergencyContact[];
  subscribeBus: (busId: number) => void;
  unsubscribeBus: (busId: number) => void;
  subscribeParent: (parentId: number) => void;
  subscribeTeacher: (teacherId: number) => void;
  subscribeDispatcher: (dispatcherId: number) => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export function SocketProvider({ children }: { children: ReactNode }) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [busLocations, setBusLocations] = useState<Record<number, BusLocation>>(
    {},
  );
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [arrivalReceipts, setArrivalReceipts] = useState<ArrivalReceipt[]>([]);
  const [emergencyContacts, setEmergencyContacts] = useState<
    EmergencyContact[]
  >([]);

  useEffect(() => {
    const newSocket = io({
      path: "/socket.io",
      transports: ["websocket", "polling"],
    });

    newSocket.on("connect", () => {
      console.log("Socket connected:", newSocket.id);
    });

    newSocket.on("disconnect", () => {
      console.log("Socket disconnected");
    });

    newSocket.on(
      "bus:location",
      ({ busId, location }: { busId: number; location: BusLocation }) => {
        setBusLocations((prev) => ({
          ...prev,
          [busId]: location,
        }));
      },
    );

    newSocket.on("notification", (notification: Notification) => {
      setNotifications((prev) => [notification, ...prev]);
    });

    newSocket.on("arrival:receipt", (receipt: ArrivalReceipt) => {
      setArrivalReceipts((prev) => [receipt, ...prev]);
    });

    newSocket.on("emergency:contact", (contact: EmergencyContact) => {
      setEmergencyContacts((prev) => [contact, ...prev]);
    });

    newSocket.on("emergency:update", (contact: EmergencyContact) => {
      setEmergencyContacts((prev) =>
        prev.map((c) => (c.id === contact.id ? contact : c)),
      );
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, []);

  function subscribeBus(busId: number) {
    if (socket) {
      socket.emit("subscribe:bus", busId);
    }
  }

  function unsubscribeBus(busId: number) {
    if (socket) {
      socket.emit("unsubscribe:bus", busId);
    }
  }

  function subscribeParent(parentId: number) {
    if (socket) {
      socket.emit("subscribe:parent", parentId);
    }
  }

  function subscribeTeacher(teacherId: number) {
    if (socket) {
      socket.emit("subscribe:teacher", teacherId);
    }
  }

  function subscribeDispatcher(dispatcherId: number) {
    if (socket) {
      socket.emit("subscribe:dispatcher", dispatcherId);
    }
  }

  return (
    <SocketContext.Provider
      value={{
        socket,
        busLocations,
        notifications,
        arrivalReceipts,
        emergencyContacts,
        subscribeBus,
        unsubscribeBus,
        subscribeParent,
        subscribeTeacher,
        subscribeDispatcher,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error("useSocket must be used within a SocketProvider");
  }
  return context;
}
