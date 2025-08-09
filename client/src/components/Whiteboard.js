import React, { useEffect, useRef, useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import io from "socket.io-client";
import axios from "axios";
import {
  FaBrush as BrushIcon,
  FaEraser as EraserIcon,
  FaTrash as ClearIcon,
  FaSave as SaveIcon,
  FaUndo as UndoIcon,
  FaRedo as RedoIcon,
  FaPalette as ColorIcon,
  FaSlidersH as SizeIcon,
} from "react-icons/fa";
import "./Whiteboards.css";

const Whiteboard = ({ user }) => {
  const { t } = useTranslation();
  const [room, setRoom] = useState("");
  const [activeRoom, setActiveRoom] = useState("");
  const canvasRef = useRef(null);
  const [socket, setSocket] = useState(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState("#000000");
  const [brushSize, setBrushSize] = useState(5);
  const [action, setAction] = useState("brush");
  const [drawingHistory, setDrawingHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [context, setContext] = useState(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    // Set canvas size to match its display size
    const updateCanvasSize = () => {
      const container = canvas.parentElement;
      canvas.width = container.clientWidth - 40; // Account for padding
      canvas.height = Math.min(window.innerHeight * 0.7, 800); // Max height of 800px
    };

    updateCanvasSize();
    window.addEventListener("resize", updateCanvasSize);
    const ctx = canvas.getContext("2d");
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = color;
    ctx.lineWidth = brushSize;
    setContext(ctx);

    const newSocket = io(process.env.REACT_APP_API_URL, {
      auth: { token: localStorage.getItem("token") },
    });
    setSocket(newSocket);

    newSocket.on("draw", data => {
      if (data.room === activeRoom) {
        drawLine(
          data.x0,
          data.y0,
          data.x1,
          data.y1,
          data.color,
          data.size,
          false
        );
      }
    });

    newSocket.on("clear", data => {
      if (data.room === activeRoom) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    });

    // return () => newSocket.disconnect();
    return () => {
      window.removeEventListener("resize", updateCanvasSize);
      if (socket) socket.disconnect();
    };
  }, [activeRoom, color, brushSize]);

  const drawLine = useCallback(
    (x0, y0, x1, y1, color, size, emit) => {
      const ctx = canvasRef.current.getContext("2d");
      ctx.strokeStyle = action === "eraser" ? "#FFFFFF" : color;
      ctx.lineWidth = size;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();

      if (emit && socket && activeRoom) {
        socket.emit("draw", {
          room: activeRoom,
          x0,
          y0,
          x1,
          y1,
          color: action === "eraser" ? "#FFFFFF" : color,
          size: brushSize,
        });
      }
    },
    [action, activeRoom, socket, brushSize]
  );

  const handleMouseDown = e => {
    setIsDrawing(true);
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = canvasRef.current.width / rect.width;
    const scaleY = canvasRef.current.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;
    const ctx = canvasRef.current.getContext("2d");
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.currentX = x;
    ctx.currentY = y;
    saveDrawingState();
  };

  const handleMouseMove = e => {
    if (!isDrawing) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = canvasRef.current.width / rect.width;
    const scaleY = canvasRef.current.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;
    const ctx = canvasRef.current.getContext("2d");
    drawLine(
      ctx.currentX || x,
      ctx.currentY || y,
      x,
      y,
      color,
      brushSize,
      true
    );
    ctx.currentX = x;
    ctx.currentY = y;
  };

  const handleMouseUp = () => {
    setIsDrawing(false);
    const ctx = canvasRef.current.getContext("2d");
    ctx.currentX = null;
    ctx.currentY = null;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (socket && activeRoom) socket.emit("clear", { room: activeRoom });
    saveDrawingState();
  };

  const saveDrawingState = () => {
    const canvas = canvasRef.current;
    const imageData = canvas.toDataURL();
    setDrawingHistory(prev => [...prev.slice(0, historyIndex + 1), imageData]);
    setHistoryIndex(prev => prev + 1);
  };

  const undo = () => {
    if (historyIndex <= 0) return;
    const newIndex = historyIndex - 1;
    loadDrawingState(newIndex);
  };

  const redo = () => {
    if (historyIndex >= drawingHistory.length - 1) return;
    const newIndex = historyIndex + 1;
    loadDrawingState(newIndex);
  };

  const loadDrawingState = index => {
    const img = new Image();
    img.src = drawingHistory[index];
    img.onload = () => {
      const ctx = canvasRef.current.getContext("2d");
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      ctx.drawImage(img, 0, 0);
    };
    setHistoryIndex(index);
  };

  const saveToServer = async () => {
    if (!activeRoom) {
      alert(t("whiteboard.noRoomError"));
      return;
    }
    try {
      const canvas = canvasRef.current;
      const data = canvas.toDataURL();
      await axios.post(
        `${process.env.REACT_APP_API_URL}/api/whiteboard/save`,
        { room: activeRoom, data },
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );
      alert(t("whiteboard.saveSuccess"));
    } catch (error) {
      console.error("Save failed:", error);
      alert(t("whiteboard.saveError"));
    }
  };

  const handleJoinRoom = async e => {
    e.preventDefault();
    if (!user || !user._id) {
      alert(t("whiteboard.noUserError"));
      return;
    }
    if (room && socket) {
      try {
        socket.emit("join-room", { room, userId: user._id });
        const res = await axios.get(
          `${process.env.REACT_APP_API_URL}/api/whiteboard/${room}`,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          }
        );
        if (res.data.data) {
          const img = new Image();
          img.src = res.data.data;
          img.onload = () => {
            const ctx = canvasRef.current.getContext("2d");
            ctx.clearRect(
              0,
              0,
              canvasRef.current.width,
              canvasRef.current.height
            );
            ctx.drawImage(img, 0, 0);
          };
        }
        setActiveRoom(room);
        setRoom("");
        console.log("Joined room:", room);
      } catch (error) {
        console.error("Error joining room:", error);
        alert(t("whiteboard.joinRoomError"));
      }
    }
  };

  return (
    <div className="whiteboard-container">
      <h2>{t("whiteboard.title")}</h2>
      <form onSubmit={handleJoinRoom} className="room-form">
        <input
          type="text"
          value={room}
          onChange={e => setRoom(e.target.value)}
          placeholder={t("whiteboard.room")}
          disabled={activeRoom}
          className="border p-2 rounded mr-2 w-full"
        />
        <button
          type="submit"
          disabled={activeRoom}
          // className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600"
          className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600 whitespace-nowrap" /* Added whitespace-nowrap */
        >
          {t("whiteboard.open")}
        </button>
      </form>
      <div className="whiteboard-toolbar">
        <button
          onClick={() => setAction("brush")}
          className={action === "brush" ? "active" : ""}
          title={t("whiteboard.brushTool")}
        >
          <BrushIcon />
        </button>
        <button
          onClick={() => setAction("eraser")}
          className={action === "eraser" ? "active" : ""}
          title={t("whiteboard.eraserTool")}
        >
          <EraserIcon />
        </button>
        <div className="tool-group" title={t("whiteboard.colorPicker")}>
          <ColorIcon />
          <input
            type="color"
            value={color}
            onChange={e => setColor(e.target.value)}
          />
        </div>
        <div className="tool-group" title={t("whiteboard.brushSize")}>
          <SizeIcon />
          <input
            type="range"
            min="1"
            max="20"
            value={brushSize}
            onChange={e => setBrushSize(e.target.value)}
          />
          <span>{brushSize}</span>
        </div>
        <button
          onClick={undo}
          disabled={historyIndex <= 0}
          title={t("whiteboard.undo")}
        >
          <UndoIcon />
        </button>
        <button
          onClick={redo}
          disabled={historyIndex >= drawingHistory.length - 1}
          title={t("whiteboard.redo")}
        >
          <RedoIcon />
        </button>
        <button onClick={clearCanvas} title={t("whiteboard.clear")}>
          <ClearIcon />
        </button>
        <button
          onClick={saveToServer}
          disabled={!activeRoom}
          title={t("whiteboard.save")}
        >
          <SaveIcon />
        </button>
      </div>
      <canvas
        ref={canvasRef}
        className="whiteboard-canvas"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />
    </div>
  );
};

export default Whiteboard;
