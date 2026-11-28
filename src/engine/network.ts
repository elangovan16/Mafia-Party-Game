/* ================================================================
   engine/network.ts – P2P Multiplayer via PeerJS
   Supports: hotspot play, online play via shared 6-char room code
   ================================================================ */

import Peer, { DataConnection } from 'peerjs';
import type { NetworkMessage } from '../types/game';

export type MessageHandler = (peerId: string, data: NetworkMessage) => void;

export interface RoomCallbackResult {
  success: boolean;
  roomCode?: string;
  error?: string;
}

const PEER_CONFIG = {
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:global.stun.twilio.com:3478' },
    ],
  },
};

let peer: Peer | null = null;
let connections: Record<string, DataConnection> = {};
let roomCode: string | null = null;
let isHost = false;
let myPeerId: string | null = null;
let onMessageCallback: MessageHandler | null = null;

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function roomCodeToPeerId(code: string): string {
  return `mafia-room-${code.toUpperCase()}`;
}

function setupConnection(conn: DataConnection): void {
  const peerId = conn.peer;
  connections[peerId] = conn;

  conn.on('data', (data) => {
    if (onMessageCallback && data && typeof data === 'object') {
      onMessageCallback(peerId, data as NetworkMessage);
    }
  });

  conn.on('close', () => {
    delete connections[peerId];
    if (onMessageCallback) {
      onMessageCallback(peerId, { type: 'player_left' });
    }
  });

  conn.on('error', (err) => {
    console.error('[Network] Conn error:', err);
  });
}

export const Network = {
  init(onMessage: MessageHandler): void {
    onMessageCallback = onMessage;
  },

  createRoom(callback: (res: RoomCallbackResult) => void): void {
    this.disconnect();
    isHost = true;
    roomCode = generateRoomCode();
    const peerId = roomCodeToPeerId(roomCode);

    peer = new Peer(peerId, PEER_CONFIG);

    peer.on('open', (id) => {
      myPeerId = id;
      callback({ success: true, roomCode: roomCode ?? undefined });
    });

    peer.on('connection', (conn) => {
      setupConnection(conn);
    });

    peer.on('error', (err: { type?: string; message?: string }) => {
      console.error('[Network] Peer error:', err);
      if (err.type === 'unavailable-id') {
        roomCode = generateRoomCode();
        try {
          peer?.destroy();
        } catch {
          // ignore
        }
        this.createRoom(callback);
      } else {
        callback({ success: false, error: err.message || 'Peer error' });
      }
    });

    peer.on('disconnected', () => {
      try {
        peer?.reconnect();
      } catch {
        // ignore
      }
    });
  },

  joinRoom(
    code: string,
    playerName: string,
    callback: (res: RoomCallbackResult) => void
  ): void {
    this.disconnect();
    isHost = false;
    roomCode = code.toUpperCase();
    const hostPeerId = roomCodeToPeerId(roomCode);

    peer = new Peer(PEER_CONFIG);

    peer.on('open', (id) => {
      myPeerId = id;
      if (!peer) return;

      const conn = peer.connect(hostPeerId, {
        reliable: true,
        metadata: { name: playerName },
      });

      conn.on('open', () => {
        setupConnection(conn);
        callback({ success: true, roomCode: roomCode ?? undefined });
      });

      conn.on('error', () => {
        callback({ success: false, error: 'Could not connect to room.' });
      });
    });

    peer.on('error', (err: { type?: string }) => {
      const msg =
        err.type === 'peer-unavailable'
          ? 'Room not found. Check the code!'
          : 'Connection error.';
      callback({ success: false, error: msg });
    });
  },

  send(peerId: string, data: NetworkMessage): void {
    const conn = connections[peerId];
    if (conn && conn.open) {
      conn.send(data);
    }
  },

  broadcast(data: NetworkMessage, excludeId: string | null = null): void {
    for (const [peerId, conn] of Object.entries(connections)) {
      if (peerId !== excludeId && conn.open) {
        conn.send(data);
      }
    }
  },

  sendToHost(data: NetworkMessage): void {
    const peers = Object.keys(connections);
    if (peers.length > 0) {
      this.send(peers[0], data);
    }
  },

  getConnectedPeers(): string[] {
    return Object.keys(connections);
  },

  getRoomCode(): string | null {
    return roomCode;
  },

  getIsHost(): boolean {
    return isHost;
  },

  getMyPeerId(): string | null {
    return myPeerId;
  },

  disconnect(): void {
    for (const conn of Object.values(connections)) {
      try {
        conn.close();
      } catch {
        // ignore
      }
    }
    connections = {};
    if (peer) {
      try {
        peer.destroy();
      } catch {
        // ignore
      }
      peer = null;
    }
    roomCode = null;
    isHost = false;
    myPeerId = null;
  },
};
