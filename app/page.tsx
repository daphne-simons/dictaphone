'use client';

import { useState, useRef, useEffect } from 'react';

type AppState = 'idle' | 'recording' | 'uploading' | 'done' | 'error';

export default function Home() {
  const [appState, setAppState] = useState<AppState>('idle');
  const [seconds, setSeconds] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    };
  }, []);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60).toString().padStart(2, '0');
    const sec = (s % 60).toString().padStart(2, '0');
    return `${m}:${sec}`;
  };

  const startRecording = async () => {
    setErrorMsg('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : 'audio/mp4';

      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        const ext = mimeType.includes('webm') ? 'webm' : 'mp4';
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const filename = `recording-${new Date().toISOString().replace(/[:.]/g, '-')}.${ext}`;
        await uploadRecording(blob, filename);
      };

      recorder.start(1000);
      setAppState('recording');
      setSeconds(0);
      timerRef.current = setInterval(() => setSeconds(s => s + 1), 1000);
    } catch {
      setAppState('error');
      setErrorMsg('Could not access microphone. Please allow microphone permission and try again.');
    }
  };

  const stopRecording = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (mediaRecorderRef.current) mediaRecorderRef.current.stop();
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    setAppState('uploading');
  };

  const uploadRecording = async (blob: Blob, filename: string) => {
    try {
      const formData = new FormData();
      formData.append('audio', blob, filename);
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      if (!res.ok) throw new Error('Upload failed');
      setAppState('done');
      setTimeout(() => {
        setAppState('idle');
        setSeconds(0);
      }, 3000);
    } catch {
      setAppState('error');
      setErrorMsg('Could not save recording. Please check your internet and try again.');
    }
  };

  const reset = () => {
    setAppState('idle');
    setSeconds(0);
    setErrorMsg('');
  };

  return (
    <main className="app">
      <div className="card">
        <h1 className="title">Voice Recorder</h1>

        <div className="status-area">
          {appState === 'idle' && (
            <p className="status-text">Ready to record</p>
          )}
          {appState === 'recording' && (
            <div className="timer-wrap">
              <span className="dot" />
              <p className="timer">{formatTime(seconds)}</p>
            </div>
          )}
          {appState === 'uploading' && (
            <p className="status-text saving">Saving to cloud…</p>
          )}
          {appState === 'done' && (
            <p className="status-text saved">✓ Saved!</p>
          )}
          {appState === 'error' && (
            <p className="status-text error-text">{errorMsg}</p>
          )}
        </div>

        <div className="btn-wrap">
          {appState === 'idle' && (
            <button className="btn btn-record" onClick={startRecording}>
              <span className="btn-icon">🎙</span>
              <span>Record</span>
            </button>
          )}
          {appState === 'recording' && (
            <button className="btn btn-stop" onClick={stopRecording}>
              <span className="btn-icon">⏹</span>
              <span>Stop</span>
            </button>
          )}
          {appState === 'uploading' && (
            <button className="btn btn-disabled" disabled>
              <span className="spinner" />
              <span>Saving…</span>
            </button>
          )}
          {appState === 'done' && (
            <button className="btn btn-done" disabled>
              <span className="btn-icon">✓</span>
              <span>Done!</span>
            </button>
          )}
          {appState === 'error' && (
            <button className="btn btn-record" onClick={reset}>
              <span className="btn-icon">↩</span>
              <span>Try Again</span>
            </button>
          )}
        </div>
      </div>
    </main>
  );
}