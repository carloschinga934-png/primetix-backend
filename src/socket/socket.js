import { Server } from 'socket.io';

let io = null;

/**
 * Normaliza el identificador de una room de evento.
 */
function eventRoom(eventSlug) {
  return `event:${String(eventSlug)}`;
}

/**
 * Inicializa Socket.IO sobre el servidor HTTP.
 */
export function initializeSocket(
  httpServer
) {
  io = new Server(
    httpServer,
    {
      cors: {
        origin: [
          'http://localhost:3000',
          'http://localhost:3001',
        ],

        methods: [
          'GET',
          'POST',
        ],

        credentials:
          false,
      },
    }
  );

  io.on(
    'connection',
    (socket) => {
      console.log(
        `[socket] conectado: ${socket.id}`
      );

      /**
       * El Frontend / SeatMap se suscribe
       * únicamente al evento que está viendo.
       */
      socket.on(
        'event:join',
        (payload = {}) => {
          const eventSlug =
            typeof payload.eventSlug ===
            'string'
              ? payload.eventSlug.trim()
              : '';

          if (!eventSlug) {
            return;
          }

          const room =
            eventRoom(
              eventSlug
            );

          socket.join(
            room
          );

          console.log(
            `[socket] ${socket.id} -> ${room}`
          );

          socket.emit(
            'event:joined',
            {
              eventSlug,
            }
          );
        }
      );

      /**
       * Permite salir de una room cuando
       * el usuario cambia de evento.
       */
      socket.on(
        'event:leave',
        (payload = {}) => {
          const eventSlug =
            typeof payload.eventSlug ===
            'string'
              ? payload.eventSlug.trim()
              : '';

          if (!eventSlug) {
            return;
          }

          socket.leave(
            eventRoom(
              eventSlug
            )
          );
        }
      );

      socket.on(
        'disconnect',
        (reason) => {
          console.log(
            `[socket] desconectado: ${socket.id} (${reason})`
          );
        }
      );
    }
  );

  console.log(
    '[socket] Socket.IO inicializado'
  );

  return io;
}

/**
 * Devuelve la instancia actual.
 */
export function getSocketIO() {
  return io;
}

/**
 * Notifica que el inventario de un
 * evento cambió.
 *
 * IMPORTANTE:
 * Socket NO envía el stock como fuente
 * de verdad.
 *
 * Solo notifica al cliente que debe
 * volver a consultar el backend.
 */
export function emitInventoryUpdated({
  eventSlug,
  reason = 'inventory_changed',
  orderId = null,
}) {
  if (
    !io ||
    !eventSlug
  ) {
    return;
  }

  io
    .to(
      eventRoom(
        eventSlug
      )
    )
    .emit(
      'inventory:updated',
      {
        eventSlug,

        reason,

        orderId,

        timestamp:
          new Date()
            .toISOString(),
      }
    );
}

/**
 * Cierra Socket.IO durante shutdown.
 */
export async function closeSocket() {
  if (!io) {
    return;
  }

  await new Promise(
    (resolve) => {
      io.close(
        () => resolve()
      );
    }
  );

  io = null;

  console.log(
    '[socket] Socket.IO cerrado'
  );
}