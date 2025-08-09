import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import io from "socket.io-client";
import axios from "axios";

const VideoCall = ({ user }) => {
  const { t } = useTranslation();
  const [room, setRoom] = useState("");
  const [activeRoom, setActiveRoom] = useState("");
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const [socket, setSocket] = useState(null);
  const peerConnectionRef = useRef(null);

  useEffect(() => {
    const newSocket = io(process.env.REACT_APP_API_URL, {
      auth: { token: localStorage.getItem("token") },
    });
    setSocket(newSocket);

    newSocket.on("connect", () =>
      console.log("Socket connected:", newSocket.id)
    );
    newSocket.on("offer", handleOffer);
    newSocket.on("answer", handleAnswer);
    newSocket.on("ice-candidate", handleIceCandidate);

    return () => {
      newSocket.disconnect();
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
      }
    };
  }, []);

  const handleJoinRoom = async e => {
    e.preventDefault();
    if (room && socket) {
      try {
        socket.emit("join-room", { room, userId: user._id });
        await axios.post(
          `${process.env.REACT_APP_API_URL}/api/video-call/room`,
          { userId: user._id, room },
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          }
        );
        setActiveRoom(room);
        setRoom("");

        peerConnectionRef.current = new RTCPeerConnection({
          iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
        });

        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
        localVideoRef.current.srcObject = stream;
        stream
          .getTracks()
          .forEach(track => peerConnectionRef.current.addTrack(track, stream));

        peerConnectionRef.current.onicecandidate = event => {
          if (event.candidate) {
            socket.emit("ice-candidate", { room, candidate: event.candidate });
          }
        };

        peerConnectionRef.current.ontrack = event => {
          remoteVideoRef.current.srcObject = event.streams[0];
        };

        const offer = await peerConnectionRef.current.createOffer();
        await peerConnectionRef.current.setLocalDescription(offer);
        socket.emit("offer", { room, offer });
      } catch (error) {
        console.error("Error joining room or starting video:", error);
      }
    }
  };

  const handleLeaveRoom = () => {
    if (socket && activeRoom) {
      socket.emit("leave-room", { room: activeRoom });

      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
        peerConnectionRef.current = null;
      }

      if (localVideoRef.current?.srcObject) {
        localVideoRef.current.srcObject
          .getTracks()
          .forEach(track => track.stop());
        localVideoRef.current.srcObject = null;
      }

      if (remoteVideoRef.current?.srcObject) {
        remoteVideoRef.current.srcObject = null;
      }

      setActiveRoom("");
    }
  };

  const handleOffer = async data => {
    try {
      await peerConnectionRef.current.setRemoteDescription(
        new RTCSessionDescription(data.offer)
      );
      const answer = await peerConnectionRef.current.createAnswer();
      await peerConnectionRef.current.setLocalDescription(answer);
      socket.emit("answer", { room: data.room, answer });
    } catch (error) {
      console.error("Error handling offer:", error);
    }
  };

  const handleAnswer = async data => {
    try {
      await peerConnectionRef.current.setRemoteDescription(
        new RTCSessionDescription(data.answer)
      );
    } catch (error) {
      console.error("Error handling answer:", error);
    }
  };

  const handleIceCandidate = async data => {
    try {
      await peerConnectionRef.current.addIceCandidate(
        new RTCIceCandidate(data.candidate)
      );
    } catch (error) {
      console.error("Error handling ICE candidate:", error);
    }
  };

  return (
    <div className="video-call-container max-w-md mx-auto bg-white p-6 rounded-lg shadow-md border border-green-500">
      <h2 className="text-xl font-semibold mb-4">{t("videoCall.title")}</h2>

      {activeRoom && (
        <p className="mb-4 text-green-600">Joined room: {activeRoom}</p>
      )}

      {/* Room Join Form */}
      <form onSubmit={handleJoinRoom} className="mb-4 flex flex-col gap-2">
        <input
          type="text"
          value={room}
          onChange={e => setRoom(e.target.value)}
          placeholder={t("videoCall.roomPlaceholder")}
          className="border p-2 rounded"
          aria-label={t("videoCall.roomPlaceholder")}
          disabled={activeRoom}
        />
        <div className="flex gap-2">
          <button
            type="submit"
            className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600 disabled:bg-gray-400 flex-1"
            disabled={activeRoom}
          >
            {t("videoCall.joinRoom")}
          </button>
          <button
            type="button"
            onClick={handleLeaveRoom}
            className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 disabled:bg-gray-400 flex-1"
            disabled={!activeRoom}
          >
            {t("videoCall.leaveRoom")}
          </button>
        </div>
      </form>

      {/* Video Streams */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <h3 className="text-lg font-medium">{t("videoCall.localVideo")}</h3>
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className="w-full rounded border"
          ></video>
        </div>
        <div>
          <h3 className="text-lg font-medium">{t("videoCall.remoteVideo")}</h3>
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="w-full rounded border"
          ></video>
        </div>
      </div>
    </div>
  );
};

export default VideoCall;
