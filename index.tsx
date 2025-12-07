/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI } from "@google/genai";

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column' as const,
    position: 'fixed' as const,
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    background: '#000',
    overflow: 'hidden',
    fontFamily: "'Inter', system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
  },
  header: {
    flexShrink: 0,
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 20px',
    background: 'rgba(0,0,0,0.8)',
    backdropFilter: 'blur(10px)',
    zIndex: 20,
    borderBottom: '1px solid rgba(255,255,255,0.1)'
  },
  gameWrapper: {
    flex: 1,
    position: 'relative' as const,
    width: '100%',
    height: '100%',
    background: '#000',
    overflow: 'hidden',
  },
  iframe: {
    width: '100%',
    height: '100%',
    border: 'none',
    display: 'block',
    backgroundColor: '#000',
    pointerEvents: 'none' as const, // Passthrough for clicks usually, but we might want interaction later
  },
  controlsOverlay: {
    position: 'absolute' as const,
    bottom: '30px',
    left: '50%',
    transform: 'translateX(-50%)',
    width: '90%',
    maxWidth: '800px',
    background: 'rgba(10, 10, 10, 0.85)',
    backdropFilter: 'blur(12px)',
    borderRadius: '24px',
    padding: '24px',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '20px',
    zIndex: 30,
    boxShadow: '0 20px 50px rgba(0,0,0,0.5)'
  },
  controlRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '20px'
  },
  sliderGroup: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '8px'
  },
  sliderLabel: {
    color: '#aaa',
    fontSize: '11px',
    fontWeight: 600,
    textTransform: 'uppercase' as const,
    letterSpacing: '1px',
    display: 'flex',
    justifyContent: 'space-between'
  },
  sliderInput: {
    width: '100%',
    height: '6px',
    background: '#333',
    borderRadius: '10px',
    outline: 'none',
    appearance: 'none' as const,
    cursor: 'pointer',
  },
  buttonGroup: {
    display: 'flex',
    gap: '8px',
  },
  button: (active: boolean) => ({
    background: active ? '#ffffff' : 'rgba(255, 255, 255, 0.05)',
    color: active ? '#000000' : '#ffffff',
    border: '1px solid ' + (active ? '#ffffff' : 'rgba(255, 255, 255, 0.1)'),
    padding: '4px 12px',
    borderRadius: '100px',
    fontSize: '12px',
    fontWeight: '600' as const,
    cursor: 'pointer',
    transition: 'all 0.2s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
    outline: 'none',
  }),
  modalOverlay: {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    background: 'rgba(0, 0, 0, 0.85)',
    backdropFilter: 'blur(8px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'auto' as const,
    zIndex: 50,
  },
  modal: {
    background: '#111',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    borderRadius: '24px',
    padding: '32px',
    width: '480px',
    maxWidth: '90%',
    color: '#fff',
    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
    animation: 'fadeIn 0.2s ease-out',
  },
  modalHeader: {
    marginTop: '0',
    fontSize: '24px',
    fontWeight: 700,
    marginBottom: '16px',
    backgroundClip: 'text',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  modalSub: {
    fontSize: '14px',
    lineHeight: '1.6',
    color: '#ccc',
    marginBottom: '20px',
  },
  closeBtn: {
    background: '#fff',
    color: '#000',
    border: 'none',
    padding: '8px 16px',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer',
    float: 'right' as const,
  },
  promptBox: {
    background: '#000',
    border: '1px solid #333',
    borderRadius: '12px',
    padding: '16px',
    fontFamily: 'monospace',
    fontSize: '13px',
    color: '#fff',
    minHeight: '150px',
    maxHeight: '300px',
    overflow: 'auto',
    whiteSpace: 'pre-wrap' as const,
  },
  loadingContainer: {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#000',
    zIndex: 5,
  },
  loadingText: {
    color: '#666',
    fontSize: '14px',
    letterSpacing: '2px',
    textTransform: 'uppercase' as const,
    animation: 'pulse 1.5s infinite',
  }
};

const PROMPTS = {
  gemini2p5: `
Create a high-fidelity, single-file HTML Three.js visualizer designed for a live stream background. The scene should be an infinite, looped 3D animation of a "Synthwave/Retrowave" grid landscape.

### 1. Visual Aesthetics
*   **Atmosphere:** A dark, moody, neon-lit void. Deep blacks, glowing grid lines, and a massive retro sun on the horizon.
*   **Camera:** Cinematic auto-pilot. The camera should gently drift forward over the terrain, occasionally panning slightly, but never stopping. It should feel like an endless flight.
*   **Post-Processing:** Use EffectComposer with UnrealBloomPass. This is critical. Everything must have a soft, dreamy, high-end glow.

### 2. Reactivity & Customization
The visualizer must expose an API to control the environment in real-time. It must listen for a \`window.postMessage\` event with type \`'UPDATE_PARAMS'\`. The payload will contain:
*   \`bpm\` (Number, 60-180): Controls the pulse rate of the sun and lights.
*   \`temperature\` (Number, 0-1): 
    *   0 = Cool Palette (Cyans, Deep Purples, Blues).
    *   1 = Warm Palette (Hot Pinks, Oranges, Reds).
    *   The code must continuously interpolate colors based on this value.
*   \`intensity\` (Number, 0-1): Controls the strength of the bloom and the speed/height of the terrain deformation or wave effects.
*   \`speed\` (Number, 0-2): Global speed multiplier for the forward movement.

### 3. Implementation Details
*   **Procedural Terrain:** Use a moving grid or displacement map for the floor.
*   **Particles:** Floating dust motes or stars that react (pulse) to the BPM.
*   **Single File:** All code, including Three.js (via CDN), shaders, and logic must be in one file.
*   **Performance:** Optimize for steady 60FPS background usage.
`,
  gemini3: `
Create a high-fidelity, single-file HTML Three.js visualizer designed for a live stream background. The scene should be an infinite, looped 3D animation of a "Synthwave/Retrowave" grid landscape.

### 1. Visual Aesthetics
*   **Atmosphere:** A dark, moody, neon-lit void. Deep blacks, glowing grid lines, and a massive retro sun on the horizon.
*   **Camera:** Cinematic auto-pilot. The camera should gently drift forward over the terrain, occasionally panning slightly, but never stopping. It should feel like an endless flight.
*   **Post-Processing:** Use EffectComposer with UnrealBloomPass. This is critical. Everything must have a soft, dreamy, high-end glow.

### 2. Reactivity & Customization
The visualizer must expose an API to control the environment in real-time. It must listen for a \`window.postMessage\` event with type \`'UPDATE_PARAMS'\`. The payload will contain:
*   \`bpm\` (Number, 60-180): Controls the pulse rate of the sun and lights.
*   \`temperature\` (Number, 0-1): 
    *   0 = Cool Palette (Cyans, Deep Purples, Blues).
    *   1 = Warm Palette (Hot Pinks, Oranges, Reds).
    *   The code must continuously interpolate colors based on this value.
*   \`intensity\` (Number, 0-1): Controls the strength of the bloom and the speed/height of the terrain deformation or wave effects.
*   \`speed\` (Number, 0-2): Global speed multiplier for the forward movement.

### 3. Implementation Details
*   **Procedural Terrain:** Use a moving grid or displacement map for the floor.
*   **Particles:** Floating dust motes or stars that react (pulse) to the BPM.
*   **Single File:** All code, including Three.js (via CDN), shaders, and logic must be in one file.
*   **Performance:** Optimize for steady 60FPS background usage.
`
};

function App() {
  const [activeModel, setActiveModel] = useState('gemini3'); 
  const [showPrompt, setShowPrompt] = useState(false);
  
  // Visualizer Parameters
  const [params, setParams] = useState({
    bpm: 120,
    temperature: 0.2,
    intensity: 0.6,
    speed: 1.0
  });

  const [gameHtml, setGameHtml] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingText, setLoadingText] = useState('Initializing Visualizer...');
  
  const htmlCache = useRef<{ [key: string]: string }>({});
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Send updates to iframe whenever params change
  useEffect(() => {
    const iframe = iframeRef.current;
    if (iframe && iframe.contentWindow) {
      iframe.contentWindow.postMessage({
        type: 'UPDATE_PARAMS',
        payload: params
      }, '*');
    }
  }, [params]);

  const switchModel = (model: string) => {
    if (activeModel === model) return;
    setGameHtml(null);
    setIsLoading(true);
    setLoadingText('Loading Engine...');
    setActiveModel(model);
  };

  useEffect(() => {
    let isMounted = true;
    const url = activeModel === 'gemini3' ? './init/gemini3.html' : './init/gemini2p5.html';

    const loadGame = async () => {
      if (htmlCache.current[url] && !isLoading) {
         // handle cached
      }

      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to load visualizer');
        let html = await response.text();
        
        const baseTag = '<base href="./init/">';
        if (html.includes('<head')) {
            html = html.replace(/<head[^>]*>/i, `$&${baseTag}`);
        } else {
            html = `${baseTag}${html}`;
        }
        
        htmlCache.current[url] = html;
        
        if (isMounted) {
          setGameHtml(html);
          setIsLoading(false);
        }
      } catch (e) {
        console.error(e);
        if (isMounted) {
          setGameHtml('<div style="color:white;display:flex;height:100%;justify-content:center;align-items:center;font-family:sans-serif;">Failed to load visualizer.</div>');
          setIsLoading(false);
        }
      }
    };
    
    loadGame();

    return () => {
      isMounted = false;
    };
  }, [activeModel]);

  // Handle Remix
  const handleRemixAction = async (modification: string) => {
    if (!gameHtml) return;
    
    setIsLoading(true);
    setLoadingText('GENERATING NEW VISUALS...');

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const modelId = activeModel === 'gemini3' ? 'gemini-3-pro-preview' : 'gemini-2.5-flash';
        const currentPrompt = PROMPTS[activeModel as keyof typeof PROMPTS];

        const systemInstruction = `
You are an expert Creative Technologist and 3D Web Graphics Engineer.
Your task is to modify the provided web visualizer code based on the user's remix request.
Output ONLY the raw HTML code. 
CRITICAL: Ensure the code listens for 'UPDATE_PARAMS' messages to update 'bpm', 'temperature', 'intensity', and 'speed'.
Preserve the script tag that handles these messages.
`;

        const response = await ai.models.generateContent({
            model: modelId,
            config: { systemInstruction },
            contents: [
                {
                    role: 'user',
                    parts: [
                        { text: `ORIGINAL PROMPT CONTEXT:\n${currentPrompt}` },
                        { text: `CURRENT SOURCE CODE:\n${gameHtml}` },
                        { text: `REMIX INSTRUCTION: Apply this visual modification: "${modification}". Keep it a single HTML file.` }
                    ]
                }
            ]
        });

        let text = response.text;
        text = text.replace(/^```html\s*/, '').replace(/^```\s*/, '').replace(/```$/, '');
        
        const baseTag = '<base href="./init/">';
        if (!text.includes('<base') && !text.includes('init/')) {
             if (text.includes('<head')) {
                text = text.replace(/<head[^>]*>/i, `$&${baseTag}`);
            }
        }
        
        setGameHtml(text);

    } catch (error) {
        console.error("Remix failed", error);
        alert("Remix failed. Please try again.");
    } finally {
        setIsLoading(false);
    }
  };

  const handleIFrameLoad = () => {
    // Send initial params
    const iframe = iframeRef.current;
    if (iframe && iframe.contentWindow) {
      iframe.contentWindow.postMessage({
        type: 'UPDATE_PARAMS',
        payload: params
      }, '*');
    }
  };

  return (
    <div style={styles.container}>
      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: scale(0.98); } to { opacity: 1; transform: scale(1); } }
        @keyframes pulse { 0% { opacity: 0.4; } 50% { opacity: 1; } 100% { opacity: 0.4; } }
        * { box-sizing: border-box; }
        input[type=range] { -webkit-appearance: none; background: transparent; }
        input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; height: 16px; width: 16px; border-radius: 50%; background: #fff; cursor: pointer; margin-top: -5px; box-shadow: 0 0 10px rgba(255,255,255,0.5); }
        input[type=range]::-webkit-slider-runnable-track { width: 100%; height: 6px; cursor: pointer; background: rgba(255,255,255,0.2); border-radius: 10px; }
      `}</style>

      {/* Header */}
      <div style={styles.header}>
        <div style={styles.buttonGroup}>
          <button 
            style={styles.button(activeModel === 'gemini2p5')}
            onClick={() => switchModel('gemini2p5')}
          >
            2.5 Flash
          </button>
          <button 
            style={styles.button(activeModel === 'gemini3')}
            onClick={() => switchModel('gemini3')}
          >
            3 Pro
          </button>
        </div>
        <div style={{color: '#fff', fontSize: '14px', fontWeight: 600, letterSpacing: '1px'}}>
          LIVE STREAM BACKGROUND GEN
        </div>
        <div style={styles.buttonGroup}>
          <button 
            style={styles.button(showPrompt)}
            onClick={() => setShowPrompt(true)}
          >
            Info
          </button>
        </div>
      </div>

      {/* Main Viewport */}
      <div style={styles.gameWrapper}>
        {(isLoading || !gameHtml) && (
          <div style={styles.loadingContainer}>
            <div style={styles.loadingText}>{loadingText}</div>
          </div>
        )}

        {!isLoading && gameHtml && (
          <iframe 
            ref={iframeRef}
            key={activeModel + gameHtml.length}
            srcDoc={gameHtml}
            style={styles.iframe} 
            title="Visualizer Canvas"
            sandbox="allow-scripts allow-same-origin"
            onLoad={handleIFrameLoad}
          />
        )}
      </div>

      {/* Control Panel Overlay */}
      <div style={styles.controlsOverlay}>
        <div style={styles.controlRow}>
          <div style={styles.sliderGroup}>
            <div style={styles.sliderLabel}>
              <span>Color Temperature</span>
              <span>{Math.round(params.temperature * 100)}%</span>
            </div>
            <input 
              type="range" min="0" max="1" step="0.01"
              value={params.temperature}
              onChange={(e) => setParams(p => ({...p, temperature: parseFloat(e.target.value)}))}
            />
          </div>
          <div style={styles.sliderGroup}>
            <div style={styles.sliderLabel}>
              <span>Music BPM</span>
              <span>{params.bpm}</span>
            </div>
            <input 
              type="range" min="60" max="180" step="1"
              value={params.bpm}
              onChange={(e) => setParams(p => ({...p, bpm: parseInt(e.target.value)}))}
            />
          </div>
        </div>

        <div style={styles.controlRow}>
          <div style={styles.sliderGroup}>
            <div style={styles.sliderLabel}>
              <span>Effect Intensity</span>
              <span>{Math.round(params.intensity * 100)}%</span>
            </div>
            <input 
              type="range" min="0" max="1" step="0.01"
              value={params.intensity}
              onChange={(e) => setParams(p => ({...p, intensity: parseFloat(e.target.value)}))}
            />
          </div>
          <div style={styles.sliderGroup}>
            <div style={styles.sliderLabel}>
              <span>Camera Speed</span>
              <span>{params.speed.toFixed(1)}x</span>
            </div>
            <input 
              type="range" min="0" max="2" step="0.1"
              value={params.speed}
              onChange={(e) => setParams(p => ({...p, speed: parseFloat(e.target.value)}))}
            />
          </div>
        </div>

        {/* Quick Style Remixes */}
        <div style={{display: 'flex', gap: '10px', marginTop: '10px', justifyContent: 'center'}}>
          {['Wireframe Mode', 'Floating Islands', 'Cyber Rain'].map(style => (
             <button 
               key={style}
               style={{...styles.button(false), padding: '8px 16px', border: '1px solid #444', background: 'rgba(0,0,0,0.5)'}}
               onClick={() => handleRemixAction(style)}
             >
               + Add {style}
             </button>
          ))}
        </div>
      </div>

      {/* Info Modal */}
      {showPrompt && (
        <div style={styles.modalOverlay} onClick={() => setShowPrompt(false)}>
          <div style={styles.modal} onClick={e => e.stopPropagation()}>
            <h2 style={{...styles.modalHeader, background: 'linear-gradient(to right, #00ffff, #ff00ff)'}}>Visualizer Engine</h2>
            <p style={styles.modalSub}>
              This background generator is powered by Gemini 3 Pro. It creates a seamless loop for live streams and responds to parameter changes in real-time.
            </p>
            <div style={styles.promptBox}>
              {PROMPTS[activeModel as keyof typeof PROMPTS]}
            </div>
            <button style={styles.closeBtn} onClick={() => setShowPrompt(false)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}

const root = createRoot(document.getElementById('root') || document.body);
root.render(<App />);