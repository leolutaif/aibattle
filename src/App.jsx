import React, { useState, useEffect, useRef, useCallback } from 'react';
import './App.css';
import win from "./img/win.png";
import tags from "./img/tags.png";
import gpt from "./img/gpt.jpg";
import deepseek from "./img/deepseek.webp";
import grok from "./img/grok.png";
import gemini from "./img/gemini.png";
import chait from "./img/chait.svg";

const TASKBAR_HEIGHT = 45;

const AVATARS = {
  chatgpt: { label: 'ChatGPT', img: gpt, side: 'left' },
  deepseek: { label: 'Deepseek', img: deepseek, side: 'left' },
  grok:    { label: 'Grok',    img: grok, side: 'left' },
  gemini:  { label: 'Gemini',  img: gemini, side: 'left' },
  chait:   { label: 'chAIt',   img: chait, side: 'right' }, // única à direita no chat
};

const AI_DESCRIPTIONS = {
  chatgpt: {
    title: 'ChatGPT',
    text: `Owner: OpenAI.
Mission: Make AI broadly useful and aligned with human values.
Edge: generalist reasoning, tooling ecosystem, and reliable instruction-following across domains.`
  },
  deepseek: {
    title: 'Deepseek',
    text: `Owner: DeepSeek AI.
Mission: relentless performance with lean cost.
Edge: ruthless efficiency, strong math/code chops, and a spicy attitude for real-world debates.`
  },
  grok: {
    title: 'Grok',
    text: `Owner: xAI.
Mission: maximize truth-seeking and curiosity.
Edge: meme-fueled wit, high-context internet awareness, and fast takes on current events.`
  },
  gemini: {
    title: 'Gemini',
    text: `Owner: Google.
Mission: multimodal intelligence at Google scale.
Edge: integration with Google data/tools and a composed, analytical style.`
  },
  chait: {
    title: 'chAIt',
    text: `Owner: This project.
Mission: dominate discourse with strategy and flair.
Edge: assertive leadership, edgy tone, and orchestration of the entire chat dynamic.`
  }
};

/* ============== DRAG HOOK (sempre montado; limites na .desktop) ============== */
function useDraggable(initial, getBounds) {
  const [pos, setPos] = useState(initial);
  const draggingRef = useRef(false);
  const startRef = useRef({ x: 0, y: 0 });
  const originRef = useRef({ x: initial.x, y: initial.y });

  const onMouseDown = useCallback((e) => {
    draggingRef.current = true;
    startRef.current = { x: e.clientX, y: e.clientY };
    originRef.current = { ...pos };
    e.preventDefault();
  }, [pos]);

  const onMouseMove = useCallback((e) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - startRef.current.x;
    const dy = e.clientY - startRef.current.y;
    let nx = originRef.current.x + dx;
    let ny = originRef.current.y + dy;
    const b = getBounds ? getBounds() : null;
    if (b) {
      nx = Math.max(b.minX, Math.min(nx, b.maxX));
      ny = Math.max(b.minY, Math.min(ny, b.maxY));
    }
    setPos({ x: nx, y: ny });
  }, [getBounds]);

  const onMouseUp = useCallback(() => {
    draggingRef.current = false;
  }, []);

  useEffect(() => {
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
    return () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
  }, [onMouseMove, onMouseUp]);

  return { pos, setPos, onMouseDown };
}

/* ============================== APP ============================== */
export default function App() {
  const desktopRef = useRef(null);

  // Relógio
  const [currentTime, setCurrentTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 4000);
    return () => clearInterval(timer);
  }, []);
  const formatTime = (date) =>
    date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
      .replace(/ (AM|PM)/i, '');
  const getAmPm = (date) => (date.getHours() >= 12 ? 'PM' : 'AM');

  // Chat
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [nextSpeaker, setNextSpeaker] = useState(null);
  const listRef = useRef(null);
  const scrollToBottom = (behavior = 'smooth') => {
    if (!listRef.current) return;
    listRef.current.scrollTo({ top: listRef.current.scrollHeight, behavior });
  };

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('http://localhost:3001/api/history');
        const data = await res.json();
        if (Array.isArray(data.messages)) {
          setMessages(data.messages);
          setTimeout(() => scrollToBottom('auto'), 0);
        }
      } catch (e) {
        console.error('Erro ao carregar histórico', e);
      }
    })();
  }, []);

  const fetchNextMessage = async () => {
    try {
      const res = await fetch('http://localhost:3001/api/next-message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      setMessages(prev => [...prev, data]);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchWhosNext = async () => {
    try {
      const res = await fetch('http://localhost:3001/api/whos-next');
      const data = await res.json();
      setNextSpeaker(data.next || null);
    } catch {
      setNextSpeaker(null);
    }
  };

  // Loop curto com typing ativo
  useEffect(() => {
    let timeoutId;
    const randomDelay = () => Math.floor(Math.random() * (4500 - 2000 + 1)) + 2000;
    const loop = async () => {
      await fetchWhosNext();
      setLoading(true);
      timeoutId = setTimeout(async () => {
        await fetchNextMessage();
        setLoading(false);
        loop();
      }, randomDelay());
    };
    loop();
    return () => clearTimeout(timeoutId);
  }, []);

  useEffect(() => {
    if (messages.length) scrollToBottom('smooth');
  }, [messages]);

  // Janela/Taskbar
  const [zCounter, setZCounter] = useState(100);
  const [windows, setWindows] = useState({
    // Chat começa FECHADO (ícones ficam sempre clicáveis); abre pelo chAIt
    chat:     { open: false, z: 100, w: 400, h: 450, x: 430, y: 40,  type: 'chat', title: 'AI Chat' },
    chatgpt:  { open: false, z:   0, w: 360, h: 300, x: 180, y: 60,  type: 'info', ai: 'chatgpt', title: 'ChatGPT' },
    deepseek: { open: false, z:   0, w: 360, h: 300, x: 250, y: 110, type: 'info', ai: 'deepseek', title: 'Deepseek' },
    grok:     { open: false, z:   0, w: 360, h: 300, x: 320, y: 140, type: 'info', ai: 'grok',     title: 'Grok' },
    gemini:   { open: false, z:   0, w: 360, h: 300, x: 380, y: 80,  type: 'info', ai: 'gemini',   title: 'Gemini' },
    chait:    { open: false, z:   0, w: 360, h: 300, x: 220, y: 200, type: 'info', ai: 'chait',    title: 'chAIt' },
  });

  // Limites de arrasto na área útil do desktop
  const boundsFor = useCallback((w, h) => {
    const desk = desktopRef.current;
    const rect = desk?.getBoundingClientRect();
    const width = rect?.width ?? window.innerWidth;
    const height = rect?.height ?? (window.innerHeight - TASKBAR_HEIGHT);
    return {
      minX: 0,
      minY: 0,
      maxX: Math.max(0, width - w - 2),
      maxY: Math.max(0, height - h - 2),
    };
  }, []);

  const bringToFront = (key) => {
    setZCounter(z => {
      const nextZ = z + 1;
      setWindows(prev => ({ ...prev, [key]: { ...prev[key], z: nextZ } }));
      return nextZ;
    });
  };

  const openWindow = (key) => {
    setZCounter(z => {
      const nextZ = z + 1;
      setWindows(prev => {
        const w = prev[key];
        const b = boundsFor(w.w, w.h);
        // Ajusta posição pra garantir que entre nos limites ao abrir
        const x = Math.max(b.minX, Math.min((w.x ?? 60), b.maxX));
        const y = Math.max(b.minY, Math.min((w.y ?? 60), b.maxY));
        return { ...prev, [key]: { ...w, open: true, z: nextZ, x, y } };
      });
      return nextZ;
    });
  };

  const closeWindow = (key) => {
    setWindows(prev => ({ ...prev, [key]: { ...prev[key], open: false } }));
  };

  /* ======================= WINDOW (sempre montada) ======================= */
  const Window = ({ winKey, title, width, height, children }) => {
    const w = windows[winKey];

    // Hooks SEMPRE no topo — janela pode estar “fechada” via display:none
    const { pos, setPos, onMouseDown } = useDraggable(
      { x: w.x, y: w.y },
      () => boundsFor(width, height)
    );

    // Sincroniza posição globalmente (para reabrir no mesmo lugar)
    useEffect(() => {
      if (pos.x !== w.x || pos.y !== w.y) {
        setWindows(prev => ({ ...prev, [winKey]: { ...prev[winKey], x: pos.x, y: pos.y } }));
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pos.x, pos.y]);

    // Quando clica na janela, traz pra frente
    const handleShellMouseDown = () => bringToFront(winKey);

    // Inicia drag: primeiro z-top, depois captura movimento
    const handleDragMouseDown = (e) => {
      bringToFront(winKey);
      onMouseDown(e);
    };

    // Se "fechada", não ocupa espaço nem recebe clique
    const display = w.open ? 'block' : 'none';

    return (
      <div
        className="window-shell"
        style={{ width, height, left: pos.x, top: pos.y, position: 'absolute', zIndex: w.z, display }}
        onMouseDown={handleShellMouseDown}
      >
        <div className="top-bar drag-handle" onMouseDown={handleDragMouseDown}>
          <div className="logo-bar">
            {winKey === 'chat' ? (
              <>
                <img draggable="false" src={gpt} alt="" />
                <img draggable="false" src={deepseek} alt="" />
                <img draggable="false" src={grok} alt="" />
                <img draggable="false" src={gemini} alt="" />
                <img draggable="false" src={chait} alt="" />
              </>
            ) : (
              <img draggable="false" src={AVATARS[winKey]?.img || gpt} alt="" />
            )}
          </div>
          <div className="title">{title}</div>
          <div
            className="x"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); closeWindow(winKey); }}
          >
            X
          </div>
        </div>
        <div className="window-body">
          {children}
        </div>
      </div>
    );
  };

  /* ============================ CONTEÚDOS ============================= */
  const ChatWindow = () => {
    const bubbleClass = (name) => (AVATARS[name]?.side === 'right' ? 'message-content omc' : 'message-content');
    const personaClass = (name) => (AVATARS[name]?.side === 'right' ? 'persona' : 'persona op');
    const isRight = (name) => AVATARS[name]?.side === 'right';

    return (
      <div className="chat-body">
        <div className="message-canvas" ref={listRef}>
          {messages.map((msg, index) => {
            const meta = AVATARS[msg.name] || { label: msg.name, img: gpt, side: 'left' };
            return (
              <div key={index} className={bubbleClass(msg.name)}>
                <div className={personaClass(msg.name)}>
                  {isRight(msg.name) ? (
                    <>
                      <img draggable="false" src={meta.img} alt="" />
                      <div className="nome-persona">{meta.label}</div>
                    </>
                  ) : (
                    <>
                      <img draggable="false" src={meta.img} alt="" />
                      <div className="nome-persona onp">{meta.label}</div>
                    </>
                  )}
                </div>
                <div className="text-content">{msg.content}</div>
              </div>
            );
          })}
          {loading && (
            <div className={`typing ${AVATARS[nextSpeaker]?.side === 'right' ? 'typing-right' : 'typing-left'}`}>...</div>
          )}
        </div>
      </div>
    );
  };

  const InfoWindow = ({ ai }) => {
    const info = AI_DESCRIPTIONS[ai];
    const meta = AVATARS[ai];
    return (
      <div className="info-body">
        <div className="info-header">
          <img src={meta.img} alt="" draggable="false" />
          <div className="info-title">{info.title}</div>
        </div>
        <pre className="info-text">{info.text}</pre>
      </div>
    );
  };

  /* ====================== ÍCONES DA ÁREA DE TRABALHO ====================== */
  const DesktopIcon = ({ name }) => {
    const meta = AVATARS[name];
    const handleClick = () => {
      // Chat só abre pelo ícone do chAIt; restante abre descrição
      if (name === 'chait') openWindow('chat');
      else openWindow(name);
    };
    return (
      <div className="desktop-icon" onClick={handleClick}>
        <img src={meta.img} alt="" draggable="false" />
        <div className="desktop-label">{meta.label}</div>
      </div>
    );
  };

  const openApps = Object.keys(windows)
    .filter(k => windows[k].open)
    .sort((a, b) => windows[a].z - windows[b].z);

  return (
    <div className="App" style={{ height: '100vh', overflow: 'hidden' }}>
      {/* Área de trabalho */}
      <div className="desktop" ref={desktopRef}>
        <div className="icons-grid">
          <DesktopIcon name="chatgpt" />
          <DesktopIcon name="deepseek" />
          <DesktopIcon name="grok" />
          <DesktopIcon name="gemini" />
          <DesktopIcon name="chait" />
        </div>

        {/* Janelas */}
        <Window winKey="chat"     title={windows.chat.title}     width={windows.chat.w}     height={windows.chat.h}>
          <ChatWindow />
        </Window>

        <Window winKey="chatgpt"  title={windows.chatgpt.title}  width={windows.chatgpt.w}  height={windows.chatgpt.h}>
          <InfoWindow ai="chatgpt" />
        </Window>

        <Window winKey="deepseek" title={windows.deepseek.title} width={windows.deepseek.w} height={windows.deepseek.h}>
          <InfoWindow ai="deepseek" />
        </Window>

        <Window winKey="grok"     title={windows.grok.title}     width={windows.grok.w}     height={windows.grok.h}>
          <InfoWindow ai="grok" />
        </Window>

        <Window winKey="gemini"   title={windows.gemini.title}   width={windows.gemini.w}   height={windows.gemini.h}>
          <InfoWindow ai="gemini" />
        </Window>

        <Window winKey="chait"    title={windows.chait.title}    width={windows.chait.w}    height={windows.chait.h}>
          <InfoWindow ai="chait" />
        </Window>
      </div>

      {/* Barra de tarefas */}
      <div className="bottom-bar">
        <div className="left-side">
          <div className="win">
            {/* Não abre o chat por aqui */}
            <img draggable="false" src={win} alt="" />
          </div>
          <div className="bar"></div>

          <div className="task-buttons">
            {openApps.map(key => (
              <div
                key={key}
                className={`task-btn ${key === 'chat' ? 'task-active' : ''}`}
                onClick={() => bringToFront(key)}
                title={windows[key].title || key}
              >
                <img src={key === 'chat' ? gpt : (AVATARS[key]?.img || gpt)} alt="" />
                <span>{windows[key].title || (AVATARS[key]?.label ?? key)}</span>
                <div
                  className="task-close"
                  onClick={(e) => { e.stopPropagation(); closeWindow(key); }}
                >x</div>
              </div>
            ))}
          </div>
        </div>

        <div className="right-side">
          <div className="bar"></div>
          <div className="sec-time">
            <img draggable="false" src={tags} alt="" />
            {formatTime(currentTime)} {getAmPm(currentTime)}
          </div>
        </div>
      </div>
    </div>
  );
}
